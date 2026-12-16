import { z } from 'zod';

export const ProviderIdSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
  'together',
]);

export const TaskTypeSchema = z.enum([
  'chat',
  'classification_extraction',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic_multistep',
]);

export const QualityRequirementSchema = z.enum([
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
]);

export const WorkloadInputSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1, 'Workload name is required').max(80, 'Max 80 characters'),
  provider: ProviderIdSchema,
  modelId: z.string().min(1, 'Select a model').max(80),
  monthlyRequests: z.coerce
    .number()
    .finite()
    .int('Must be a whole number')
    .min(1, 'Must be at least 1 request/month')
    .max(10_000_000_000, 'Exceeds supported monthly volume'),
  avgInputTokens: z.coerce
    .number()
    .finite()
    .int('Must be a whole number')
    .min(1, 'Must be at least 1 input token')
    .max(2_000_000, 'Exceeds max context limit'),
  avgOutputTokens: z.coerce
    .number()
    .finite()
    .int('Must be a whole number')
    .min(0, 'Cannot be negative')
    .max(1_000_000, 'Exceeds max output limit'),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.coerce.number().finite().min(0).max(95),
  batchEligiblePct: z.coerce.number().finite().min(0).max(100),
});

export const ExtractedWorkloadDraftSchema = z.object({
  name: z.string().trim().min(1).max(80),
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(80),
  monthlyRequests: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(1_000_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(95),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
  notes: z.string().max(400).default(''),
});

export const AnalyzeWorkloadRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters describing your AI workload.')
    .max(2500, 'Description cannot exceed 2,500 characters.'),
});

export const CreateReportRequestSchema = z.object({
  workloads: z.array(WorkloadInputSchema).min(1).max(20),
  includeCommittedCapacity: z.boolean().default(true),
});

export const LeadSubmissionSchema = z.object({
  reportId: z.string().trim().min(4).max(64),
  email: z.string().trim().email('Enter a valid email address').max(160),
  companyName: z.string().trim().max(120).optional().default(''),
  jobRole: z.string().trim().max(100).optional().default(''),
  monthlySpendBand: z.string().trim().max(60).optional().default(''),
  alertOnly: z.boolean().optional().default(false),
  website: z.string().max(0, 'Invalid submission').optional().default(''),
});
