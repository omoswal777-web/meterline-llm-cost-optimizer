import {
  MODEL_CATALOG,
  PRICING_VERIFIED_DATE,
  PROVIDER_METADATA,
  getModelById,
} from './catalog.ts';
import type {
  AlternativeModelOption,
  ModelCatalogEntry,
  OptimizationReport,
  QualityRequirement,
  TaskType,
  WorkloadInput,
  WorkloadOptimizationResult,
} from './types.ts';

export const ROUTING_EASY_REQUEST_SHARE = 0.35;
export const CACHE_WRITE_REFRESH_SHARE = 0.05;
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;

export const OPTIMIZATION_ORDER = [
  '1. Model Downgrade — selects the cheapest catalog model whose verified quality tier and task capability satisfy your quality requirement.',
  '2. Prompt Caching — applies provider-specific cache-read discounts and cache-write refresh surcharges solely to the repeated input prefix on the recommended model.',
  '3. Batch Processing — applies documented batch discounts only to the remaining post-downgrade, post-caching spend for asynchronous requests.',
  '4. Intelligent Routing — routes 35% of remaining easy requests to the cheapest task-compatible smallest model (scaled by effective caching/batch ratios so discounts never stack twice).',
  '5. Committed Capacity (Meterline Assumption) — applies an assumed 20% discount strictly to the remaining optimized spend.',
];

export const DECLARED_ASSUMPTIONS = [
  'All calculations are deterministic estimates using published per-million-token pricing verified on 2026-12-15.',
  'Prompt caching assumes 95% cache hit efficiency and 5% cache write/refresh overhead on the repeated prefix.',
  'Intelligent routing conservatively assumes 35% of requests are routine enough for a smallest-tier model when quality is not locked to frontier.',
  'Committed capacity applies an assumed 20% enterprise commitment discount to remaining post-optimization spend (clearly separated as a Meterline assumption).',
  'Providers or models without published batch or caching rates are marked unavailable rather than estimated.',
];

export function computeBaseMonthlyCost(
  model: ModelCatalogEntry,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputMillions = (monthlyRequests * avgInputTokens) / 1_000_000;
  const outputMillions = (monthlyRequests * avgOutputTokens) / 1_000_000;
  return inputMillions * model.inputPricePer1M + outputMillions * model.outputPricePer1M;
}

function getMinimumQualityRank(
  qualityRequirement: QualityRequirement,
  taskType: TaskType
): 1 | 2 | 3 {
  if (qualityRequirement === 'must_stay_frontier') {
    return 3;
  }
  if (qualityRequirement === 'good_enough') {
    return 2;
  }
  // Cheapest that works: protect multi-step agentic reliability at mid-tier minimum
  if (taskType === 'agentic_multistep') {
    return 2;
  }
  return 1;
}

function isModelEligibleForWorkload(
  candidate: ModelCatalogEntry,
  workload: WorkloadInput
): boolean {
  const minRank = getMinimumQualityRank(workload.qualityRequirement, workload.taskType);
  if (candidate.qualityRank < minRank) {
    return false;
  }
  // Ensure total prompt context fits comfortably inside the model's context window
  if (workload.avgInputTokens + workload.avgOutputTokens > candidate.contextWindow) {
    return false;
  }
  // Require strong task coverage for specialized tasks like code generation & agentic workflows
  if (
    (workload.taskType === 'code_generation' || workload.taskType === 'agentic_multistep') &&
    !candidate.strongTasks.includes(workload.taskType)
  ) {
    return false;
  }
  return true;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateWorkloadOptimization(
  workload: WorkloadInput,
  includeCommittedCapacity = true
): WorkloadOptimizationResult {
  const currentModel = getModelById(workload.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId: ${workload.modelId}`);
  }

  const baselineMonthlyCost = computeBaseMonthlyCost(
    currentModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens
  );

  const eligibleCandidates = MODEL_CATALOG.filter((m) =>
    isModelEligibleForWorkload(m, workload)
  )
    .map((model) => ({
      model,
      cost: computeBaseMonthlyCost(
        model,
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.cost - b.cost);

  const cheapestEligible = eligibleCandidates[0];
  const recommendedEntry =
    cheapestEligible && cheapestEligible.cost < baselineMonthlyCost - 0.001
      ? cheapestEligible
      : { model: currentModel, cost: baselineMonthlyCost };

  const recommendedModel = recommendedEntry.model;
  const afterDowngradeCost = recommendedEntry.cost;
  const downgradeSavings = Math.max(0, baselineMonthlyCost - afterDowngradeCost);

  const availabilityNotes: string[] = [];

  // Step C: Prompt Caching applied to recommendedModel on repeatedPrefixPct
  let cachingSavings = 0;
  if (workload.repeatedPrefixPct > 0) {
    if (recommendedModel.cacheReadPricePer1M !== null) {
      const prefixMillions =
        ((workload.monthlyRequests * workload.avgInputTokens) / 1_000_000) *
        (workload.repeatedPrefixPct / 100);
      const standardPrefixCost = prefixMillions * recommendedModel.inputPricePer1M;
      const writeMultiplier = recommendedModel.cacheWriteMultiplier ?? 1.0;
      const cachedPrefixCost =
        prefixMillions *
        ((1 - CACHE_WRITE_REFRESH_SHARE) * recommendedModel.cacheReadPricePer1M +
          CACHE_WRITE_REFRESH_SHARE * recommendedModel.inputPricePer1M * writeMultiplier);
      if (cachedPrefixCost < standardPrefixCost) {
        cachingSavings = standardPrefixCost - cachedPrefixCost;
      }
    } else {
      availabilityNotes.push(
        `Prompt caching pricing is unavailable for ${recommendedModel.name} (${PROVIDER_METADATA[recommendedModel.provider].label}).`
      );
    }
  }
  const afterCachingCost = Math.max(0, afterDowngradeCost - cachingSavings);

  // Step D: Batch Processing applied sequentially to afterCachingCost
  let batchSavings = 0;
  if (workload.batchEligiblePct > 0) {
    if (recommendedModel.batchDiscountRate !== null) {
      batchSavings =
        afterCachingCost *
        (workload.batchEligiblePct / 100) *
        recommendedModel.batchDiscountRate;
    } else {
      availabilityNotes.push(
        `Batch API discount is unavailable for ${recommendedModel.name} (${PROVIDER_METADATA[recommendedModel.provider].label}).`
      );
    }
  }
  const afterBatchCost = Math.max(0, afterCachingCost - batchSavings);

  // Step E: Intelligent Routing (35% easy requests routed to cheapest task-compatible smallest model)
  let routingSavings = 0;
  if (
    recommendedModel.tier !== 'smallest' &&
    workload.qualityRequirement !== 'must_stay_frontier'
  ) {
    const smallestRouteCandidate = MODEL_CATALOG.filter(
      (m) =>
        m.tier === 'smallest' &&
        workload.avgInputTokens + workload.avgOutputTokens <= m.contextWindow &&
        (workload.taskType !== 'code_generation' || m.strongTasks.includes('code_generation'))
    )
      .map((m) => ({
        model: m,
        cost: computeBaseMonthlyCost(
          m,
          workload.monthlyRequests,
          workload.avgInputTokens,
          workload.avgOutputTokens
        ),
      }))
      .sort((a, b) => a.cost - b.cost)[0];

    if (smallestRouteCandidate && smallestRouteCandidate.cost < afterDowngradeCost) {
      const effectiveRatio =
        afterDowngradeCost > 0 ? afterBatchCost / afterDowngradeCost : 1;
      routingSavings =
        ROUTING_EASY_REQUEST_SHARE *
        (afterDowngradeCost - smallestRouteCandidate.cost) *
        effectiveRatio;
    }
  }
  const afterRoutingCost = Math.max(0, afterBatchCost - routingSavings);

  // Step F: Committed Capacity (20% Meterline assumption on remaining optimized spend)
  const committedSavings = includeCommittedCapacity
    ? afterRoutingCost * COMMITTED_CAPACITY_DISCOUNT
    : 0;
  const afterCommittedCost = Math.max(0, afterRoutingCost - committedSavings);

  const optimizedMonthlyCost = afterCommittedCost;
  const monthlySavings = Math.max(0, baselineMonthlyCost - optimizedMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    baselineMonthlyCost > 0 ? (monthlySavings / baselineMonthlyCost) * 100 : 0;

  // Build Top 3 alternatives excluding the primary recommended model
  const alternatives: AlternativeModelOption[] = eligibleCandidates
    .filter((entry) => entry.model.id !== recommendedModel.id)
    .slice(0, 3)
    .map((entry) => ({
      modelId: entry.model.id,
      modelName: entry.model.name,
      provider: entry.model.provider,
      tier: entry.model.tier,
      monthlyCost: roundCurrency(entry.cost),
      monthlySavingsVsCurrent: roundCurrency(baselineMonthlyCost - entry.cost),
      tradeOffNote: entry.model.tradeOffNote,
    }));

  const explanation =
    recommendedModel.id !== currentModel.id
      ? `Switching from ${currentModel.name} to ${recommendedModel.name} satisfies your ${workload.qualityRequirement.replace(/_/g, ' ')} target while cutting base token spend by ${Math.round((downgradeSavings / Math.max(baselineMonthlyCost, 0.0001)) * 100)}%.`
      : `${currentModel.name} is already the most cost-effective verified option for this workload's quality and task constraints.`;

  const tradeOffs: string[] = [recommendedModel.tradeOffNote];
  if (workload.batchEligiblePct > 0 && recommendedModel.batchDiscountRate !== null) {
    tradeOffs.push(
      `Batching ${workload.batchEligiblePct}% of requests defers completion up to 24 hours.`
    );
  }
  if (routingSavings > 0) {
    tradeOffs.push(
      'Intelligent routing assumes a lightweight classifier separates 35% routine prompts from complex queries.'
    );
  }

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    currentModel,
    recommendedModel,
    baselineMonthlyCost,
    afterDowngradeCost,
    afterCachingCost,
    afterBatchCost,
    afterRoutingCost,
    afterCommittedCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPct,
    levers: {
      modelDowngrade: downgradeSavings,
      promptCaching: cachingSavings,
      batchProcessing: batchSavings,
      intelligentRouting: routingSavings,
      committedCapacity: committedSavings,
    },
    explanation,
    tradeOffs,
    alternatives,
    availabilityNotes,
  };
}

export function calculateOptimizationReport(
  workloads: WorkloadInput[],
  reportId: string,
  includeCommittedCapacity = true
): OptimizationReport {
  const results = workloads.map((w) =>
    calculateWorkloadOptimization(w, includeCommittedCapacity)
  );

  const baselineMonthlySpend = results.reduce((acc, r) => acc + r.baselineMonthlyCost, 0);
  const optimizedMonthlySpend = results.reduce((acc, r) => acc + r.optimizedMonthlyCost, 0);
  const monthlySavings = Math.max(0, baselineMonthlySpend - optimizedMonthlySpend);
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    baselineMonthlySpend > 0 ? (monthlySavings / baselineMonthlySpend) * 100 : 0;

  const levers = results.reduce(
    (acc, r) => ({
      modelDowngrade: acc.modelDowngrade + r.levers.modelDowngrade,
      promptCaching: acc.promptCaching + r.levers.promptCaching,
      batchProcessing: acc.batchProcessing + r.levers.batchProcessing,
      intelligentRouting: acc.intelligentRouting + r.levers.intelligentRouting,
      committedCapacity: acc.committedCapacity + r.levers.committedCapacity,
    }),
    {
      modelDowngrade: 0,
      promptCaching: 0,
      batchProcessing: 0,
      intelligentRouting: 0,
      committedCapacity: 0,
    }
  );

  return {
    reportId,
    createdAt: new Date().toISOString(),
    includeCommittedCapacity,
    totals: {
      baselineMonthlySpend,
      optimizedMonthlySpend,
      monthlySavings,
      annualSavings,
      savingsPct,
      levers,
    },
    workloads: results,
    optimizationOrder: OPTIMIZATION_ORDER,
    assumptions: DECLARED_ASSUMPTIONS,
    pricingVerifiedAt: PRICING_VERIFIED_DATE,
  };
}
