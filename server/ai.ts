import { GoogleGenAI } from '@google/genai';
import { MODEL_CATALOG, getModelsByProvider } from '../src/shared/catalog.ts';
import { ExtractedWorkloadDraftSchema } from '../src/shared/schemas.ts';
import type { ExtractedWorkloadDraft, ProviderId } from '../src/shared/types.ts';

export const MAX_DAILY_AI_SPEND_USD = 5.0;
const ESTIMATED_COST_PER_EXTRACTION_USD = 0.005;
const AI_TIMEOUT_MS = 12_000;

interface DailySpendLedger {
  date: string;
  spentUsd: number;
}

let dailySpendLedger: DailySpendLedger = {
  date: new Date().toISOString().slice(0, 10),
  spentUsd: 0,
};

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyAiSpendStatus(): { date: string; spentUsd: number; remainingUsd: number } {
  const today = getTodayUtc();
  if (dailySpendLedger.date !== today) {
    dailySpendLedger = { date: today, spentUsd: 0 };
  }
  return {
    date: dailySpendLedger.date,
    spentUsd: dailySpendLedger.spentUsd,
    remainingUsd: Math.max(0, MAX_DAILY_AI_SPEND_USD - dailySpendLedger.spentUsd),
  };
}

export function recordAiSpend(costUsd: number): void {
  const status = getDailyAiSpendStatus();
  dailySpendLedger = {
    date: status.date,
    spentUsd: status.spentUsd + costUsd,
  };
}

export function resetAiSpendForTest(): void {
  dailySpendLedger = { date: getTodayUtc(), spentUsd: 0 };
}

export const EXTRACTION_SYSTEM_INSTRUCTION = `You extract structured LLM workload specifications from a developer's plain-English description for a cost optimization calculator.
Never estimate prices or calculate savings. Only extract or conservatively infer workload parameters.
Valid providers: openai, anthropic, google, mistral, deepseek, groq, together.
Valid modelId values:
${MODEL_CATALOG.map((m) => `- ${m.id} (${m.provider}, ${m.tier})`).join('\n')}
Valid taskType values: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multistep.
Valid qualityRequirement values: must_stay_frontier, good_enough, cheapest_that_works.
Rules:
1. Map generic model mentions (e.g. "GPT models", "Claude", "Gemini") to the closest flagship/mid-tier modelId in the valid list and add "modelId" to inferredFields.
2. If monthlyRequests, avgInputTokens, avgOutputTokens, repeatedPrefixPct, or batchEligiblePct are omitted, provide conservative realistic defaults (e.g. 50000 requests, 1500 input tokens, 400 output tokens, 0 repeatedPrefixPct, 0 batchEligiblePct) and list every defaulted or guessed field name in inferredFields.
3. Return strict JSON matching the schema.`;

const WORKLOAD_JSON_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short descriptive name for this workload' },
    provider: {
      type: 'string',
      enum: ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq', 'together'],
    },
    modelId: { type: 'string', description: 'Catalog model ID matching the provider' },
    monthlyRequests: { type: 'integer', description: 'Estimated monthly request count' },
    avgInputTokens: { type: 'integer', description: 'Average input tokens per request' },
    avgOutputTokens: { type: 'integer', description: 'Average output tokens per request' },
    taskType: {
      type: 'string',
      enum: [
        'chat',
        'classification_extraction',
        'summarisation',
        'code_generation',
        'rag_qa',
        'agentic_multistep',
      ],
    },
    qualityRequirement: {
      type: 'string',
      enum: ['must_stay_frontier', 'good_enough', 'cheapest_that_works'],
    },
    repeatedPrefixPct: {
      type: 'number',
      description: 'Percentage of input tokens that are a repeated system/context prefix (0-95)',
    },
    batchEligiblePct: {
      type: 'number',
      description: 'Percentage of requests that can tolerate up to 24h async batching (0-100)',
    },
    inferredFields: {
      type: 'array',
      items: { type: 'string' },
      description: 'List of field names that were inferred or defaulted rather than explicitly stated',
    },
    notes: {
      type: 'string',
      description: 'Short explanation of what was inferred for user review',
    },
  },
  required: [
    'name',
    'provider',
    'modelId',
    'monthlyRequests',
    'avgInputTokens',
    'avgOutputTokens',
    'taskType',
    'qualityRequirement',
    'repeatedPrefixPct',
    'batchEligiblePct',
    'inferredFields',
    'notes',
  ],
};

export function normalizeExtractedDraft(rawJson: string): ExtractedWorkloadDraft {
  const cleaned = rawJson
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  const validated = ExtractedWorkloadDraftSchema.parse(parsed);

  const inferredSet = new Set(validated.inferredFields);
  let resolvedModelId = validated.modelId;
  const providerModels = getModelsByProvider(validated.provider as ProviderId);
  const exactMatch = providerModels.find((m) => m.id === resolvedModelId);

  if (!exactMatch) {
    const fallbackModel =
      providerModels.find((m) => m.tier === 'frontier') ??
      providerModels[0] ??
      MODEL_CATALOG[0];
    resolvedModelId = fallbackModel.id;
    inferredSet.add('modelId');
  }

  return {
    ...validated,
    modelId: resolvedModelId,
    inferredFields: Array.from(inferredSet),
  };
}

export interface AnalyzeWorkloadOutcome {
  ok: boolean;
  draft?: ExtractedWorkloadDraft;
  fallbackToManual: boolean;
  reason?: 'MISSING_API_KEY' | 'BUDGET_EXCEEDED' | 'TIMEOUT' | 'INVALID_OUTPUT' | 'API_ERROR';
  message?: string;
}

export async function analyzeWorkloadDescription(
  description: string
): Promise<AnalyzeWorkloadOutcome> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      ok: false,
      fallbackToManual: true,
      reason: 'MISSING_API_KEY',
      message:
        'AI extraction is unavailable because GEMINI_API_KEY is not configured. Continue with manual workload entry or demo presets.',
    };
  }

  const spendStatus = getDailyAiSpendStatus();
  if (spendStatus.spentUsd + ESTIMATED_COST_PER_EXTRACTION_USD > MAX_DAILY_AI_SPEND_USD) {
    return {
      ok: false,
      fallbackToManual: true,
      reason: 'BUDGET_EXCEEDED',
      message:
        'Daily AI extraction cap ($5.00/day) reached. Please enter your workload manually below.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), AI_TIMEOUT_MS);
    });

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: description,
        system_instruction: EXTRACTION_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WORKLOAD_JSON_SCHEMA,
        },
        store: false,
      }),
      timeoutPromise,
    ]);

    recordAiSpend(ESTIMATED_COST_PER_EXTRACTION_USD);

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      return {
        ok: false,
        fallbackToManual: true,
        reason: 'INVALID_OUTPUT',
        message: 'AI returned an empty response. Please enter your workload manually.',
      };
    }

    const draft = normalizeExtractedDraft(outputText);
    return {
      ok: true,
      draft,
      fallbackToManual: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown AI error';
    if (message === 'GEMINI_TIMEOUT') {
      return {
        ok: false,
        fallbackToManual: true,
        reason: 'TIMEOUT',
        message: 'AI extraction timed out after 12 seconds. Please use manual entry.',
      };
    }
    if (err instanceof SyntaxError || (err instanceof Error && err.name === 'ZodError')) {
      return {
        ok: false,
        fallbackToManual: true,
        reason: 'INVALID_OUTPUT',
        message: 'AI output could not be validated against the workload schema. Please use manual entry.',
      };
    }
    return {
      ok: false,
      fallbackToManual: true,
      reason: 'API_ERROR',
      message: 'AI extraction is temporarily unavailable. You can enter workload details manually.',
    };
  }
}
