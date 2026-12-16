# Automated Test Suite (`TESTS.md`)

Automated tests live in `tests/meterline.test.ts` and execute via Vitest (`npm test`).

## Coverage Summary (12 Automated Tests)

### Deterministic Cost Engine (6 Tests)
1. **Baseline token arithmetic**: Verifies exact USD per-million-token multiplication for input and output volume.
2. **Quality constraint enforcement**: Verifies `must_stay_frontier` locks recommendations to Tier 3 (`frontier`) and disables routing, while `cheapest_that_works` selects Tier 1 (`smallest`).
3. **Prompt caching & unavailable flagging**: Verifies cache-read + 5% write-refresh savings on Anthropic and confirms unavailable caching rates (Mistral Small 4) produce `$0` caching savings plus an availability notice.
4. **Unavailable batch pricing honesty**: Verifies providers without documented Batch API discounts (DeepSeek) do not receive fabricated batch discounts.
5. **Multi-workload report aggregation**: Verifies totals, annualization (`12x`), and savings percentages across heterogeneous workloads.
6. **Non-double-counting waterfall proof**: Proves monotonic cost reduction across all five stages and asserts `sum(levers) === monthlySavings` within floating-point precision.

### AI Validation & Fallback Safety (4 Tests)
7. **Valid JSON + unknown model normalization**: Verifies `normalizeExtractedDraft` validates Gemini JSON via Zod and maps unknown model IDs to valid provider models while marking `modelId` in `inferredFields`.
8. **Malformed AI output rejection**: Verifies invalid JSON and schema-violating objects throw cleanly for fallback handling.
9. **Missing API key fallback**: Verifies `analyzeWorkloadDescription` returns `fallbackToManual: true` (`MISSING_API_KEY`) when `GEMINI_API_KEY` is absent.
10. **$5/day hard spend cap**: Verifies `analyzeWorkloadDescription` halts with `BUDGET_EXCEEDED` and `fallbackToManual: true` once daily AI spend reaches `$5.00`.

### Input & Lead Validation (2 Tests)
11. **Invalid workload rejection**: Verifies `WorkloadInputSchema` rejects zero/negative requests, negative tokens, and out-of-range percentages.
12. **Lead email & anti-spam validation**: Verifies `LeadSubmissionSchema` validates email syntax and blocks non-empty honeypot fields.
