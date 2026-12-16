import { afterEach, describe, expect, it } from 'vitest';
import {
  MAX_DAILY_AI_SPEND_USD,
  analyzeWorkloadDescription,
  normalizeExtractedDraft,
  recordAiSpend,
  resetAiSpendForTest,
} from '../server/ai.ts';
import { getModelById } from '../src/shared/catalog.ts';
import {
  calculateOptimizationReport,
  calculateWorkloadOptimization,
  computeBaseMonthlyCost,
} from '../src/shared/engine.ts';
import { LeadSubmissionSchema, WorkloadInputSchema } from '../src/shared/schemas.ts';
import type { WorkloadInput } from '../src/shared/types.ts';

function makeWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    id: 'wl-test-1',
    name: 'Support Chatbot',
    provider: 'openai',
    modelId: 'gpt-4o',
    monthlyRequests: 50_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 60,
    batchEligiblePct: 40,
    ...overrides,
  };
}

describe('Deterministic Cost Calculation Engine', () => {
  afterEach(() => {
    resetAiSpendForTest();
  });

  it('1. Computes exact baseline monthly cost from per-million-token rates', () => {
    const gpt4o = getModelById('gpt-4o')!;
    // 50,000 * 2,000 = 100M input tokens * $2.50 = $250
    // 50,000 * 500 = 25M output tokens * $10.00 = $250 => $500.00
    const cost = computeBaseMonthlyCost(gpt4o, 50_000, 2_000, 500);
    expect(cost).toBeCloseTo(500, 6);
  });

  it('2. Respects quality constraints when selecting downgrade models', () => {
    const frontierLocked = calculateWorkloadOptimization(
      makeWorkload({ qualityRequirement: 'must_stay_frontier' }),
      false
    );
    expect(frontierLocked.recommendedModel.tier).toBe('frontier');
    expect(frontierLocked.levers.intelligentRouting).toBe(0);

    const cheapestAllowed = calculateWorkloadOptimization(
      makeWorkload({ qualityRequirement: 'cheapest_that_works' }),
      false
    );
    expect(cheapestAllowed.recommendedModel.tier).toBe('smallest');
    expect(cheapestAllowed.optimizedMonthlyCost).toBeLessThan(
      frontierLocked.optimizedMonthlyCost
    );
  });

  it('3. Applies prompt caching with refresh write overhead and skips when unsupported', () => {
    const withCaching = calculateWorkloadOptimization(
      makeWorkload({
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        taskType: 'agentic_multistep',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 80,
        batchEligiblePct: 0,
      }),
      false
    );
    expect(withCaching.recommendedModel.cacheReadPricePer1M).not.toBeNull();
    expect(withCaching.levers.promptCaching).toBeGreaterThan(0);

    // Cheapest smallest candidate (Llama 3.2 3B) has cacheReadPricePer1M === null
    const withoutCaching = calculateWorkloadOptimization(
      makeWorkload({
        provider: 'mistral',
        modelId: 'mistral-small-4',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixPct: 80,
        batchEligiblePct: 0,
      }),
      false
    );
    expect(withoutCaching.recommendedModel.cacheReadPricePer1M).toBeNull();
    expect(withoutCaching.levers.promptCaching).toBe(0);
    expect(withoutCaching.availabilityNotes.some((n) => n.includes('Prompt caching'))).toBe(true);
  });

  it('4. Marks unavailable batch pricing honestly (e.g., DeepSeek) rather than inventing discounts', () => {
    const deepseek = calculateWorkloadOptimization(
      makeWorkload({
        provider: 'deepseek',
        modelId: 'deepseek-v4-pro',
        taskType: 'agentic_multistep',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 0,
        batchEligiblePct: 100,
      }),
      false
    );
    expect(deepseek.recommendedModel.id).toBe('deepseek-v4-pro');
    expect(deepseek.recommendedModel.batchDiscountRate).toBeNull();
    expect(deepseek.levers.batchProcessing).toBe(0);
    expect(deepseek.availabilityNotes.some((n) => n.includes('Batch API'))).toBe(true);
  });

  it('5. Aggregates multiple workloads accurately in full optimization report', () => {
    const report = calculateOptimizationReport(
      [
        makeWorkload({ id: 'w1', name: 'Chat' }),
        makeWorkload({
          id: 'w2',
          name: 'Extraction',
          provider: 'anthropic',
          modelId: 'claude-opus-5-5',
          taskType: 'classification_extraction',
          qualityRequirement: 'cheapest_that_works',
          batchEligiblePct: 100,
        }),
      ],
      'ml_test_123456',
      true
    );

    expect(report.workloads).toHaveLength(2);
    expect(report.totals.annualSavings).toBeCloseTo(report.totals.monthlySavings * 12, 4);
    expect(report.totals.savingsPct).toBeGreaterThan(0);
    expect(report.totals.savingsPct).toBeLessThan(100);
  });

  it('6. Proves optimization levers run sequentially and NEVER double-count', () => {
    const result = calculateWorkloadOptimization(
      makeWorkload({
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        monthlyRequests: 100_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 800,
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 90,
        batchEligiblePct: 100,
      }),
      true
    );

    // Stage costs must be strictly non-increasing
    expect(result.afterDowngradeCost).toBeLessThanOrEqual(result.baselineMonthlyCost);
    expect(result.afterCachingCost).toBeLessThanOrEqual(result.afterDowngradeCost);
    expect(result.afterBatchCost).toBeLessThanOrEqual(result.afterCachingCost);
    expect(result.afterRoutingCost).toBeLessThanOrEqual(result.afterBatchCost);
    expect(result.afterCommittedCost).toBeLessThanOrEqual(result.afterRoutingCost);

    // Exact additive decomposition equals total savings (zero double-counting!)
    const leverSum =
      result.levers.modelDowngrade +
      result.levers.promptCaching +
      result.levers.batchProcessing +
      result.levers.intelligentRouting +
      result.levers.committedCapacity;

    expect(leverSum).toBeCloseTo(result.monthlySavings, 6);
    expect(result.optimizedMonthlyCost).toBeGreaterThan(0);
    expect(result.savingsPct).toBeLessThan(100);
  });
});

describe('AI Output Validation & Fallback Safety', () => {
  afterEach(() => {
    resetAiSpendForTest();
  });

  it('7. Validates valid Gemini JSON extraction and normalizes unknown modelId', () => {
    const rawJson = JSON.stringify({
      name: 'Support Bot',
      provider: 'openai',
      modelId: 'gpt-nonexistent-99',
      monthlyRequests: 50000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 40,
      batchEligiblePct: 0,
      inferredFields: ['repeatedPrefixPct'],
      notes: 'Mapped GPT mention to OpenAI catalog.',
    });

    const draft = normalizeExtractedDraft(rawJson);
    expect(draft.provider).toBe('openai');
    expect(getModelById(draft.modelId)).toBeDefined();
    expect(draft.inferredFields).toContain('modelId');
    expect(draft.inferredFields).toContain('repeatedPrefixPct');
  });

  it('8. Rejects malformed JSON or invalid schema output from AI', () => {
    expect(() => normalizeExtractedDraft('not valid json {')).toThrow();
    expect(() =>
      normalizeExtractedDraft(
        JSON.stringify({
          name: 'Bad Draft',
          provider: 'unknown-vendor',
          monthlyRequests: -5,
        })
      )
    ).toThrow();
  });

  it('9. Falls back cleanly to manual entry when GEMINI_API_KEY is missing', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const outcome = await analyzeWorkloadDescription(
      'Customer support chatbot running 50,000 requests monthly with 2k input tokens.'
    );
    expect(outcome.ok).toBe(false);
    expect(outcome.fallbackToManual).toBe(true);
    expect(outcome.reason).toBe('MISSING_API_KEY');
    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
  });

  it('10. Enforces hard $5/day AI spend cap', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-fake-key-for-budget-check';
    recordAiSpend(MAX_DAILY_AI_SPEND_USD);

    const outcome = await analyzeWorkloadDescription(
      'Code generation assistant with 100k monthly requests.'
    );
    expect(outcome.ok).toBe(false);
    expect(outcome.fallbackToManual).toBe(true);
    expect(outcome.reason).toBe('BUDGET_EXCEEDED');

    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    else delete process.env.GEMINI_API_KEY;
  });
});

describe('Input & Lead Submission Schema Validation', () => {
  it('11. Rejects invalid workload parameters', () => {
    const res = WorkloadInputSchema.safeParse({
      id: 'w1',
      name: '',
      provider: 'openai',
      modelId: 'gpt-4o',
      monthlyRequests: 0,
      avgInputTokens: -10,
      avgOutputTokens: 100,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 120,
      batchEligiblePct: 0,
    });
    expect(res.success).toBe(false);
  });

  it('12. Validates lead emails and blocks honeypot spam submissions', () => {
    const badEmail = LeadSubmissionSchema.safeParse({
      reportId: 'ml_1234567890ab',
      email: 'not-an-email',
    });
    expect(badEmail.success).toBe(false);

    const spamBot = LeadSubmissionSchema.safeParse({
      reportId: 'ml_1234567890ab',
      email: 'engineer@acme.com',
      website: 'https://spam.example.com',
    });
    expect(spamBot.success).toBe(false);

    const validLead = LeadSubmissionSchema.safeParse({
      reportId: 'ml_1234567890ab',
      email: 'engineer@acme.com',
      companyName: 'Acme Corp',
      jobRole: 'CTO',
    });
    expect(validLead.success).toBe(true);
  });
});
