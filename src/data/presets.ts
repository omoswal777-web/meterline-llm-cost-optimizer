import type { WorkloadInput } from '../shared/types.ts';

export interface DemoPreset {
  id: string;
  label: string;
  description: string;
  workloads: WorkloadInput[];
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'support-chatbot',
    label: 'Demo: Support Chatbot',
    description: 'Illustrative 50k/mo GPT-4o support workflow with 60% repeated system prompt',
    workloads: [
      {
        id: 'demo-support-1',
        name: 'Customer Support Chatbot (Demo)',
        provider: 'openai',
        modelId: 'gpt-4o',
        monthlyRequests: 50000,
        avgInputTokens: 2000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 60,
        batchEligiblePct: 0,
      },
    ],
  },
  {
    id: 'multi-stack',
    label: 'Demo: Multi-Workload SaaS Stack',
    description: 'Illustrative high-spend stack (> $1,000/mo savings) across OpenAI, Anthropic, and Gemini',
    workloads: [
      {
        id: 'demo-stack-1',
        name: 'Nightly Contract Extraction (Demo)',
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        monthlyRequests: 120000,
        avgInputTokens: 3200,
        avgOutputTokens: 350,
        taskType: 'classification_extraction',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixPct: 45,
        batchEligiblePct: 100,
      },
      {
        id: 'demo-stack-2',
        name: 'IDE Code Review Assistant (Demo)',
        provider: 'openai',
        modelId: 'gpt-4o',
        monthlyRequests: 180000,
        avgInputTokens: 2400,
        avgOutputTokens: 600,
        taskType: 'code_generation',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 35,
        batchEligiblePct: 10,
      },
      {
        id: 'demo-stack-3',
        name: 'Internal Docs RAG Q&A (Demo)',
        provider: 'google',
        modelId: 'gemini-3.1-pro',
        monthlyRequests: 80000,
        avgInputTokens: 4000,
        avgOutputTokens: 450,
        taskType: 'rag_qa',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 50,
        batchEligiblePct: 0,
      },
    ],
  },
  {
    id: 'already-lean',
    label: 'Demo: Already Lean Nano Stack',
    description: 'Illustrative ultra-lean workload showing honest low-savings feedback',
    workloads: [
      {
        id: 'demo-lean-1',
        name: 'Email Triage Classifier (Demo)',
        provider: 'openai',
        modelId: 'gpt-4.1-nano',
        monthlyRequests: 40000,
        avgInputTokens: 600,
        avgOutputTokens: 60,
        taskType: 'classification_extraction',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixPct: 20,
        batchEligiblePct: 0,
      },
    ],
  },
];

export function createBlankWorkload(index: number): WorkloadInput {
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Workload ${index}`,
    provider: 'openai',
    modelId: 'gpt-4o',
    monthlyRequests: 50000,
    avgInputTokens: 1500,
    avgOutputTokens: 400,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 30,
    batchEligiblePct: 0,
  };
}
