# Pricing Sources & Verification Log

All pricing in Meterline is grounded in published vendor rate cards verified on **2026-12-15**. Features or tiers without verified published pricing (for example, DeepSeek Batch API discounts or Together AI serverless prompt caching) are explicitly marked `unavailable` rather than estimated.

| Provider | Official Source URL | Batch Discount Rule | Prompt Caching Rule | Verification Date |
| :--- | :--- | :--- | :--- | :--- |
| OpenAI | https://openai.com/api/pricing | 50% off Batch API (24h SLA) | Automatic prefix cache discounts (1.0x write) | 2026-12-15 |
| Anthropic | https://www.anthropic.com/pricing | 50% off Message Batches (stackable) | 0.1x–0.05x cache read; 1.25x 5-min cache write | 2026-12-15 |
| Google Gemini | https://ai.google.dev/gemini-api/docs/pricing | 50% off Gemini Batch API | ~90% context cache read discount | 2026-12-15 |
| Mistral | https://mistral.ai/technology/#pricing | 50% off Batch API | Verified on Mistral Large 4; unavailable on older tiers | 2026-12-15 |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing | Unavailable (not documented) | Automatic prefix cache hits (peak rates used) | 2026-12-15 |
| Groq | https://groq.com/pricing | 50% off on GPT-OSS lines; unavailable on Qwen 3.8 | 50% cache discount on GPT-OSS lines | 2026-12-15 |
| Together AI | https://www.together.ai/pricing | 50% off Together Batch API | Unavailable on standard serverless pricing | 2026-12-15 |

## Meterline Declared Assumptions

1. **Cache Refresh Overhead**: Cached prefix calculation models 95% cache hits and 5% cache write/refresh overhead (`cacheWriteMultiplier`).
2. **Intelligent Routing Share**: Assumes 35% of requests on non-frontier workloads are routine enough for a task-compatible smallest model.
3. **Committed Capacity**: Assumes a 20% enterprise commitment discount on remaining post-optimization spend when toggled on (explicitly labelled as a Meterline assumption).
