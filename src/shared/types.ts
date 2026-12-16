export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'groq'
  | 'together';

export type TaskType =
  | 'chat'
  | 'classification_extraction'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic_multistep';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

export type ModelTier = 'frontier' | 'mid_tier' | 'smallest';

export interface ModelCatalogEntry {
  id: string;
  provider: ProviderId;
  name: string;
  tier: ModelTier;
  qualityRank: 1 | 2 | 3; // 3 = frontier, 2 = mid_tier, 1 = smallest
  strongTasks: TaskType[];
  inputPricePer1M: number;
  outputPricePer1M: number;
  cacheReadPricePer1M: number | null;
  cacheWriteMultiplier: number | null;
  batchDiscountRate: number | null;
  contextWindow: number;
  sourceUrl: string;
  verifiedAt: string;
  tradeOffNote: string;
}

export interface WorkloadInput {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchEligiblePct: number;
}

export interface ExtractedWorkloadDraft extends Omit<WorkloadInput, 'id'> {
  inferredFields: string[];
  notes: string;
}

export interface AlternativeModelOption {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  tier: ModelTier;
  monthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOffNote: string;
}

export interface WorkloadOptimizationResult {
  workloadId: string;
  workloadName: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  currentModel: ModelCatalogEntry;
  recommendedModel: ModelCatalogEntry;
  baselineMonthlyCost: number;
  afterDowngradeCost: number;
  afterCachingCost: number;
  afterBatchCost: number;
  afterRoutingCost: number;
  afterCommittedCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  levers: {
    modelDowngrade: number;
    promptCaching: number;
    batchProcessing: number;
    intelligentRouting: number;
    committedCapacity: number;
  };
  explanation: string;
  tradeOffs: string[];
  alternatives: AlternativeModelOption[];
  availabilityNotes: string[];
}

export interface OptimizationTotals {
  baselineMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  levers: {
    modelDowngrade: number;
    promptCaching: number;
    batchProcessing: number;
    intelligentRouting: number;
    committedCapacity: number;
  };
}

export interface OptimizationReport {
  reportId: string;
  createdAt: string;
  includeCommittedCapacity: boolean;
  totals: OptimizationTotals;
  workloads: WorkloadOptimizationResult[];
  optimizationOrder: string[];
  assumptions: string[];
  pricingVerifiedAt: string;
}

export interface LeadSubmissionInput {
  reportId: string;
  email: string;
  companyName?: string;
  jobRole?: string;
  monthlySpendBand?: string;
  alertOnly?: boolean;
  website?: string;
}
