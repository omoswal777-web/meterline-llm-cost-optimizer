# Product & Engineering Metrics (`METRICS.md`)

## North Star & Funnel Metrics

| Metric | Definition | Target Threshold (Baseline) |
| :--- | :--- | :--- |
| **Audit Completion Rate** | `%` of calculator visitors who click `Calculate Savings` and generate a report | `>= 45%` |
| **AI Review Confirmation Rate** | `%` of Gemini intake extractions confirmed into active workloads | `>= 75%` |
| **Report Share Rate** | `%` of completed audits copied via `Share Report` or viewed on `/report/:id` | `>= 25%` |
| **Qualified Lead Conversion** | `%` of reports (`> $1,000/mo` savings) submitting work email | `>= 12%` |
| **Low-Savings Alert Opt-In** | `%` of `< $50/mo` efficient audits subscribing to price-drop alerts | `>= 15%` |

## Technical & Reliability SLAs

- **AI Daily Budget Cap**: Hard `$5.00/day` ceiling enforced in `server/ai.ts`.
- **AI Extraction Latency**: `< 12s` timeout with zero-block manual fallback.
- **Deterministic Engine Precision**: `0` double-counting discrepancy (`|sum(levers) - monthlySavings| < 1e-6`).
- **Lighthouse Mobile Targets**: Performance `85+`, Accessibility `90+`, Best Practices `90+`.
