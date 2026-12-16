# Unit Economics (`UNIT_ECONOMICS.md`)

## Cost Structure per Audit Session

1. **Natural-Language Intake (Gemini `gemini-4-hydrogen`)**:
   - Average intake call: ~500 input tokens + ~250 output tokens (`~$0.0026` at published $1.50/$7.50 per 1M rates; conservatively metered at `$0.005/call` in the server budget guard).
   - Hard server cap: `$5.00/day` maximum AI spend (~1,000 extractions/day ceiling), preventing runaway abuse.
   - Manual / demo preset audits cost `$0.00` in LLM inference.
2. **Deterministic Calculation, OG SVG & Persistence**:
   - Pure Node.js/TypeScript CPU calculation (`< 1ms`), SVG generation (`< 1ms`), Supabase row write (`meterline_reports`, `meterline_leads`), and Resend email dispatch (`$0` on starter tier up to 3,000 emails/mo).
3. **Estimated Variable Cost per Saved Lead**: `< $0.01` even when Gemini intake is used.

## Revenue Model & Payback Assumptions

- **Self-Serve Calculator**: `$0` (acquisition wedge).
- **Advisory / Managed Routing Tier (High-Savings Funnel `> $1,000/mo`)**:
  - Target engagement: Percentage-of-verified-savings or fixed monthly governance retainer (`$499–$1,500/mo`) for teams spending `$5,000+/mo` on LLM APIs.
  - Gross margin on self-serve + advisory software tooling exceeds `85%` due to minimal compute/AI cost per customer.
