# Meterline Architecture

## Overview

Meterline separates probabilistic AI extraction from deterministic financial calculations.

1. **Client SPA (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 + Recharts. Persists draft workloads in `localStorage` and renders Landing, Calculator, Results, Public Report, Methodology, and Documentation views.
2. **Shared Domain Core (`src/shared/`)**: Zod schemas, verified model pricing catalog, and the pure TypeScript waterfall cost engine shared between browser validation, backend report generation, and Vitest tests.
3. **Express Backend (`server.ts`, `server/`)**:
   - `POST /api/analyze-workload`: Per-IP rate-limited Gemini Interactions API intake (`gemini-4-hydrogen`) with a $5/day spend ledger, 12s timeout, Zod validation, and manual fallback.
   - `POST /api/reports`: Validates inputs, runs `calculateOptimizationReport`, persists to Supabase or `.meterline-data/store.json`, and returns a unique `/report/:id` URL.
   - `GET /api/reports/:id`: Returns public PII-free report payloads.
   - `GET /api/og/:id`: Generates dynamic SVG Open Graph cards for social unfurls.
   - `POST /api/leads`: Rate-limited, honeypot-protected lead submission persisting PII separately and dispatching email via Resend.

## Security Boundaries

- No third-party API keys are ever bundled into `dist/` or sent to the browser.
- Express enforces a `64kb` JSON payload limit, sliding-window IP rate limits, and server-side Zod validation on every mutation endpoint.
- Public reports never query or serialize email addresses or company names.
