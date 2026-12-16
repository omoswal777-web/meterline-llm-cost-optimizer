# AI Extraction Prompts & Output Schema

Meterline uses Google Gemini (`gemini-4-hydrogen` via `@google/genai` `ai.interactions.create`) solely for natural-language workload extraction. All financial calculations run deterministically in TypeScript.

## System Instruction

```text
You extract structured LLM workload specifications from a developer's plain-English description for a cost optimization calculator.
Never estimate prices or calculate savings. Only extract or conservatively infer workload parameters.
Valid providers: openai, anthropic, google, mistral, deepseek, groq, together.
Valid taskType values: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic_multistep.
Valid qualityRequirement values: must_stay_frontier, good_enough, cheapest_that_works.
Rules:
1. Map generic model mentions (e.g. "GPT models", "Claude", "Gemini") to the closest flagship/mid-tier modelId in the valid list and add "modelId" to inferredFields.
2. If monthlyRequests, avgInputTokens, avgOutputTokens, repeatedPrefixPct, or batchEligiblePct are omitted, provide conservative realistic defaults and list every defaulted or guessed field name in inferredFields.
3. Return strict JSON matching the schema.
```

## JSON Response Schema & Zod Contract

Every Gemini response is requested with `response_format: { type: "text", mime_type: "application/json", schema }` and validated server-side with `ExtractedWorkloadDraftSchema` (`src/shared/schemas.ts`):

- `name`: string (1–80 chars)
- `provider`: `'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'groq' | 'together'`
- `modelId`: string verified against `MODEL_CATALOG`
- `monthlyRequests`: positive integer (`1` to `10,000,000,000`)
- `avgInputTokens`: positive integer (`1` to `2,000,000`)
- `avgOutputTokens`: non-negative integer (`0` to `1,000,000`)
- `taskType`: enum
- `qualityRequirement`: enum
- `repeatedPrefixPct`: number (`0` to `95`)
- `batchEligiblePct`: number (`0` to `100`)
- `inferredFields`: `string[]` (displayed as `Inferred` markers in the confirmation UI)
- `notes`: `string` (concise human-readable review note)

## Safety & Fallback Controls

- Hard `$5.00/day` spend cap enforced server-side.
- `12,000ms` timeout and per-IP rate limiting (`15 req / 15 min`).
- Missing `GEMINI_API_KEY`, invalid JSON, or Zod failures return `fallbackToManual: true` so users continue seamlessly via manual entry.
