# Model Tiers & Capability Constraints

Meterline classifies models across three deterministic quality ranks (`qualityRank`):

- **Tier 3 (`frontier`)**: Maximum reasoning depth, multi-step planning, and coding accuracy (e.g., `GPT-5`, `GPT-4o`, `Claude Opus 5.5`, `Gemini 3.1 Pro`, `Mistral Large 4`, `DeepSeek V4 Pro`, `Qwen 3.8 27B`).
- **Tier 2 (`mid_tier`)**: Balanced cost/performance workhorses suitable for production chat, RAG, summarization, and standard coding (e.g., `GPT-5 mini`, `GPT-4.1 mini`, `Claude Sonnet 5.5`, `Gemini 3.8 Flash`, `Gemini 4 Hydrogen`, `Mistral Large 3`, `Codestral`, `DeepSeek V4 Flash`, `GPT-OSS 120B`, `Llama 3.3 70B`, `Qwen 3.5 9B`).
- **Tier 1 (`smallest`)**: High-throughput, ultra-low-cost models tailored to classification, extraction, routing, and simple chat (e.g., `GPT-4.1 nano`, `GPT-4o mini`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Mistral Small 4`, `GPT-OSS 20B`, `Llama 3.2 3B`).

## Eligibility Rules

1. `must_stay_frontier` restricts downgrade candidates strictly to Tier 3 (`frontier`) and disables intelligent routing.
2. `good_enough` permits Tier 2 (`mid_tier`) and Tier 3 (`frontier`) candidates.
3. `cheapest_that_works` permits Tier 1 (`smallest`) through Tier 3, except `agentic_multistep` workloads which retain a Tier 2 minimum floor to protect multi-step reliability.
4. Any model whose `contextWindow` is smaller than `avgInputTokens + avgOutputTokens` is excluded.
5. `code_generation` and `agentic_multistep` workloads require explicit `strongTasks` coverage on the candidate model.
