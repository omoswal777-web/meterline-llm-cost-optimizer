# Meterline – LLM Cost Optimizer

Meterline is a developer-focused SaaS application that audits LLM workloads using natural-language intake (via Google Gemini) or structured workload lines, computes non-double-counting optimization savings using a deterministic TypeScript pricing engine, and generates PII-free shareable audit reports.

## Key Capabilities

- **Natural-Language Intake + Human Review**: Converts plain-English workload descriptions into structured JSON via a server-side Gemini endpoint (`gemini-4-hydrogen`) with explicit `Inferred` markers before calculation.
- **Deterministic Waterfall Cost Engine**: Evaluates Model Downgrade, Prompt Caching, Batch Processing, Intelligent Routing, and optional Committed Capacity sequentially to guarantee zero double-counting.
- **Source-Backed Pricing Catalogue**: Covers flagship, mid-tier, and smallest models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI.
- **Shareable PII-Free Reports & Lead Capture**: Generates instant `/report/:id` URLs with dynamic Open Graph SVG previews, optional Supabase storage (with local fallback), and optional Resend email delivery.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set server environment variables as needed.
3. Run local development server:
   ```bash
   npm run dev
   ```
4. Run automated tests and type checks:
   ```bash
   npm run lint
   npm test
   ```
5. Build and run production server:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

- `GEMINI_API_KEY` — Optional server-side Gemini API key for natural-language workload extraction. App falls back cleanly to manual entry if omitted.
- `APP_URL` — Public base URL used in email links and Open Graph metadata.
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` — Optional Supabase credentials for `meterline_reports` and `meterline_leads` persistence (falls back to `.meterline-data/store.json`).
- `RESEND_API_KEY` & `RESEND_FROM_EMAIL` — Optional Resend credentials for transactional email delivery.
