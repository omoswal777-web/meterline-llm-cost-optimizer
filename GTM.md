# Go-To-Market Plan (`GTM.md`)

## Positioning

- **Category**: Developer LLM Cost Governance & Inference Optimization.
- **Target ICP**: Engineering leads, Staff/Platform Engineers, and CTOs at AI-native B2B startups spending **$1,000–$50,000/month** across OpenAI, Anthropic, and Google Gemini.
- **Core Wedge**: Instant, no-login deterministic audit that quantifies exact savings from model tiering, prompt caching, batching, and routing—replacing error-prone vendor spreadsheets.

## Acquisition Channels

1. **Product-Led Shareable Reports**: Every calculation produces an unfurlable `/report/:id` link with dynamic Open Graph savings cards designed for internal Slack channels (`#eng-infra`, `#ai-platform`) and finance reviews.
2. **Launch Distribution (Product Hunt / Hacker News / Dev Communities)**: Lead with transparency—publish `PRICING_SOURCES.md` and the non-double-counting waterfall methodology openly so skeptical engineers can verify every formula.
3. **High-Spend Advisory Funnel**: Audits surfacing `> $1,000/mo` in potential savings present a contextual Committed-Capacity & Routing consultation CTA, capturing qualified leads with spend band and role context.
4. **Low-Savings Retention Loop**: Users whose workloads are already lean (`< $50/mo` delta) are offered honest feedback plus a price-drop alert subscription triggered when providers cut token rates.

## Launch Checklist (Pre-Distribution)
- Configure production `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `GEMINI_API_KEY`.
- Set `APP_URL` to the production custom domain for canonical Open Graph image unfurls.
