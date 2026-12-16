# Meterline – LLM Cost Optimizer

Meterline is a developer-focused SaaS web application that analyses LLM workloads via natural language or structured inputs, computes deterministic non-double-counting optimization savings across six major providers, and generates shareable cost-audit reports with optional email delivery.

## User Review & Critical Decisions

> [!IMPORTANT]
> All four architectural and UX choices from Phase 1 are locked in below. Review this plan and click **Proceed** to begin building, or request revisions if any workflow or visual detail should change.

- **Confirmed Decision 1 (Persistence & Email)**: Use Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) for persistent report and lead storage with an automatic server-side local file fallback when Supabase credentials are not configured; use Resend (`RESEND_API_KEY`) for transactional report emails with a preview/log fallback.
- **Confirmed Decision 2 (Entry Experience)**: Launch visitors on a dedicated SaaS landing page with primary **"Calculate My Savings"** and **"See How It Works"** CTAs, switching seamlessly into the interactive Calculator & Results workspace, Pricing Methodology page, and Documentation hub.
- **Confirmed Decision 3 (Initial Calculator State)**: Start the workload calculator empty with clearly labelled one-click illustrative demo preset buttons, an AI natural-language intake box, and a manual **"Add Workload"** builder.
- **Confirmed Decision 4 (Report Sharing & Lead Capture)**: Generate an instant PII-free shareable report URL (`/report/:id`) as soon as calculations complete, paired with an optional lead-capture form to email and save the report via Resend and Supabase.

---

## 1. Overview & Core Concept

- **What It Does**: Engineers describe their LLM traffic in plain English (extracted into structured workloads by Google Gemini on the backend and confirmed by the user) or build workload rows manually, then run a deterministic TypeScript optimization engine that evaluates model downgrades, prompt caching, batch processing, intelligent routing, and committed-capacity assumptions.
- **Target Audience / Persona**: Engineering leads, AI platform engineers, CTOs, and technical founders managing monthly OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, or Together AI bills.
- **Key Value**: Replaces guesswork and vendor spreadsheets with transparent, source-backed pricing math that prevents double-counting discounts and produces an executive-ready, shareable audit link in under two minutes.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Landing & Discovery (`/`)**: Visitors land on a Linear/Vercel-inspired dark navy hero showcasing `"Stop Overpaying for AI APIs."`, an animated deterministic savings waterfall preview (explicitly labelled illustrative), supported provider marks, a numbered how-it-works workflow, engineering benefits, FAQ accordion, and footer.
2. **Workload Intake (`/calculator`)**:
   - **Empty State & Demo Presets**: Opens clean with three one-click illustrative presets (e.g., *Customer Support Bot*, *Code Review Pipeline*, *High-Volume Document Triage*) clearly labelled as demo data.
   - **AI Natural-Language Intake**: Textarea with *"Analyse My Workload"* button sends text to the server-side Gemini endpoint, displays extracted fields with explicit *"Inferred"* markers for user review and editing, and never computes costs until the user clicks *"Confirm & Add Workload"* or *"Calculate Savings"*.
   - **Manual Workload Builder**: Supports multiple workload lines with all 9 required fields, inline Zod validation errors, helpful tooltips, and `localStorage` persistence across reloads.
3. **Results Analytics & Conditional CTAs (`/calculator` Results View)**:
   - Displays 5 KPI summary cards, a current-vs-optimized comparison bar chart, an interactive optimization-lever breakdown chart explaining execution order, a monthly-vs-annual savings projection chart, and a detailed workload comparison table (with top 3 alternatives, quality tier, 1-sentence rationale, and trade-offs per row).
   - **High-Savings Branch (`> $1,000/mo`)**: Surfaces a prominent Meterline committed-capacity consultation CTA.
   - **Low-Savings / Efficient Branch (`< $50/mo` or minimal delta)**: Displays an honest assessment that the stack is already well-tuned and offers a price-drop alert signup.
4. **Sharing, Lead Capture & Public Report (`/report/:id`)**:
   - Calculation generates a unique `/report/:id` URL immediately with a **"Share Report"** copy action and dynamic Open Graph / Twitter card image (`/api/og/:id`).
   - An optional lead-capture card (Email required; Company, Role, Spend Band optional) saves the lead to Supabase (or local fallback) and emails the report link via Resend. Public `/report/:id` views strictly omit email addresses and company names.
5. **Methodology & Documentation (`/methodology`, `/docs`)**: Dedicated transparent pricing methodology page explaining assumptions, verification dates, and source links, plus an in-app viewer for the project documentation.

### Visual Identity & Theme

- **Aesthetic Direction**: Precision developer analytics—deep dark navy surfaces paired with crisp hairline borders, high-contrast typography, and disciplined electric blue and teal accents. Full light-mode support toggled cleanly via `.dark` on `<html>` using Tailwind v4 `@custom-variant dark` and semantic theme tokens.
- **Color Palette & Mood**:
  - *Dark Mode (Default)*: Canvas `#070B14`, Structural Surface `#0D1424` / `#111B30` with `1px` `#1E293B` hairline borders, Primary Text `#F8FAFC`, Secondary Text `#94A3B8`, Electric Blue CTA `#2563EB` / `#3B82F6`, Teal Optimization Accent `#14B8A6`.
  - *Light Mode*: Canvas `#F8FAFC`, Structural Surface `#FFFFFF` with `1px` `#E2E8F0` hairline borders, Primary Text `#0F172A`, Secondary Text `#475569`.
  - *60-30-10 Budget*: 60% neutral navy/slate canvas, 30% flat single-elevation structural surfaces, 10% electric blue & teal accents strictly on primary actions and chart savings bars.
- **Typography & Hierarchy**:
  - *Display*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, tight tracking, `text-wrap: balance` on headlines).
  - *Body*: `DM Sans` (Regular 400 / Medium 500, 15px–16px, 1.6 line-height).
  - *Numeric & Code Telemetry*: `JetBrains Mono` with `tabular-nums` on every price, token count, percentage, and table column.
- **Component Styling & Restraint**:
  - Strict 3-zone Top Bar Contract: single-line `Meterline` wordmark, 4 concise nav links (`Product`, `How it works`, `Methodology`, `Docs`), and 1 primary CTA (`Calculate Savings`).
  - Zero-pill metadata discipline (unboxed inline text with `·` separators), no code-comment prefixes (`//`), no thick left accent borders (`border-l-4`), no decorative pulsing dots, and single-elevation cards.

### Interactive Feedback & Motion

- Smooth `150ms–200ms` CSS transitions (`cubic-bezier(0.16, 1, 0.3, 1)`) using `transform` and `opacity` only.
- Loading skeletons matching card/chart geometry during AI extraction or report fetching, toast notifications for copy/save/validation events, explicit empty states, and `prefers-reduced-motion` support.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 (Sequential Waterfall Cost Engine — Zero Double-Counting)**:
  - *Chosen Approach*: Apply optimizations in strict cumulative stages:
    1. **Model Downgrade** (selects cheapest catalog model whose verified quality tier & task fit satisfy the user's requirement, recalculating base token cost).
    2. **Prompt Caching** (applies provider-specific cache-read discount and cache-write surcharge only to the eligible repeated input prefix percentage on the selected model, if supported).
    3. **Batch Processing** (applies documented batch discount only to the asynchronous request percentage on non-cached or batch-eligible spend per provider rules, marking unsupported providers/models as unavailable rather than guessing).
    4. **Intelligent Routing** (conservatively routes 35% of remaining standard-tier requests to the cheapest task-compatible budget model—only when the workload isn't already on the smallest tier or locked to *"Must stay frontier"*).
    5. **Committed Capacity** (applies an explicit 20% Meterline assumption discount solely to the remaining post-optimization eligible spend, clearly flagged as an assumption).
  - *Why*: Multiplying independent percentages naively inflates savings past 100%; sequential application guarantees mathematical integrity and exact attribution per lever.
  - *Alternatives Considered*: Parallel additive discounts (rejected due to double-counting).

- **Decision 2 (Gemini Interactions API with Deterministic Fallback)**:
  - *Chosen Approach*: Use `@google/genai` via `ai.interactions.create` (`gemini-4-hydrogen`) on the Express server with strict JSON Schema `response_format`, server-side Zod validation, a 12-second timeout, per-IP rate limiting, and a hard $5/day estimated AI spend cap. When `GEMINI_API_KEY` is absent or an API error occurs, return a clear structured fallback signal so the user can proceed immediately with manual entry or demo presets.
  - *Why*: Satisfies security, cost-governance, and reliability constraints without blocking core calculator functionality.

- **Decision 3 (Source-Backed Dated Pricing Catalogue)**:
  - *Chosen Approach*: Maintain a typed, dated (`verifiedAt: "2026-12-15"`) pricing catalogue covering flagship, mid-tier, and smallest models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI, synchronized with `PRICING_SOURCES.md` and `MODEL_TIERS.md`. Unverified capabilities (e.g., batch pricing on DeepSeek) are explicitly flagged `batchDiscount: null` (`unavailable`) rather than invented.
  - *Why*: Ensures transparent, auditable numbers aligned with published vendor pricing.

- **Decision 4 (Supabase + Local Persistence Dual Adapter)**:
  - *Chosen Approach*: Build a repository layer on the Express backend that writes reports and leads to Supabase (`reports` and `leads` tables) when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are present, and transparently falls back to a server-side JSON store when unset.
  - *Why*: Production-ready for Supabase while remaining 100% runnable locally and in CI with zero external provisioning blockers.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser (React + Vite SPA)                        │
│                                                                           │
│  ┌──────────────┐   ┌───────────────────────┐   ┌──────────────────────┐  │
│  │ Landing View │   │ Calculator Workspace  │   │ Public Report & Docs │  │
│  │ Hero, FAQ,   │   │ - AI Intake (Review)  │   │ - /report/:id (PII-  │  │
│  │ Illustrative │   │ - 9-Field Form Rows   │   │   free analytics)    │  │
│  │ Chart        │   │ - Results & Recharts  │   │ - Methodology & Docs │  │
│  └──────┬───────┘   │ - Lead Capture Form   │   └──────────┬───────────┘  │
│         │           └───────────┬───────────┘              │              │
│         │       localStorage    │ fetch /api/*             │              │
└─────────┼───────────────────────┼──────────────────────────┼──────────────┘
          │                       ▼                          ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    Express Server (server.ts + Vite)                      │
│                                                                           │
│  ┌─────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │
│  │ POST /api/      │  │ POST /api/       │  │ GET /api/reports/:id     │  │
│  │ analyze-workload│  │ reports & /leads │  │ GET /api/og/:id (SVG OG) │  │
│  │ - Rate Limit    │  │ - Zod Validation │  │ - Dynamic OG / Meta      │  │
│  │ - $5/day Guard  │  │ - Honeypot + Cap │  └─────────────┬────────────┘  │
│  │ - Gemini SDK    │  └────────┬─────────┘                │               │
│  └────────┬────────┘           │                          │               │
│           │                    ▼                          ▼               │
│           │         ┌─────────────────────┐    ┌───────────────────────┐  │
│           │         │  Persistence Layer  │    │  Resend Email Client  │  │
│           ▼         │  Supabase SDK  OR   │    │  Sends Report Link if │  │
│  ┌────────────────┐ │  Local JSON Store   │    │  RESEND_API_KEY set   │  │
│  │ @google/genai  │ └─────────────────────┘    └───────────────────────┘  │
│  │ gemini-4-      │                                                       │
│  │ hydrogen       │   Shared Deterministic Engine & Pricing Catalog (TS)  │
│  └────────────────┘   (Zod Schemas · Waterfall Math · Verified Models)    │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Workload Input (`WorkloadInput`)**: `id`, `name`, `provider`, `modelId`, `monthlyRequests`, `avgInputTokens`, `avgOutputTokens`, `taskType`, `qualityRequirement`, `repeatedPrefixPct`, `batchEligiblePct`.
- **AI Extraction Result (`ExtractedWorkloadDraft`)**: Mirrors `WorkloadInput` fields plus `inferredFields: string[]` and `confidenceNotes` so the UI visibly flags AI-inferred assumptions before confirmation.
- **Deterministic Calculation Result (`OptimizationReport`)**: `reportId`, `createdAt`, `totals` (current/optimized monthly spend, monthly/annual savings, savings %, lever totals), `workloads[]` (current vs recommended model, top 3 alternatives, 1-sentence rationale, quality tier, trade-offs, sequential stage costs), and `assumptions[]`.
- **Lead Record (`LeadSubmission`)**: `id`, `reportId`, `email`, `companyName?`, `jobRole?`, `monthlySpendBand?`, `createdAt` (never returned by public `GET /api/reports/:id`).

### Interactive Component & State Mapping

- **AI Intake Panel**: Input text -> `POST /api/analyze-workload` -> loading skeleton -> editable draft review cards with *"Inferred"* tags -> user edits & clicks *"Confirm Workload"* -> appends to calculator state and persists in `localStorage`.
- **Workload Rows & Presets**: Demo preset buttons populate validated rows; Add/Remove buttons mutate the workload array; field changes validate via Zod inline without triggering fake results until *"Calculate Savings"* runs the deterministic engine.
- **Calculate & Share Flow**: Clicking *"Calculate Savings"* runs the deterministic engine, renders the interactive Recharts dashboard, and immediately creates a shareable `reportId` via `POST /api/reports`. Submitting the optional Lead Capture form posts to `POST /api/leads`, stores the lead, and triggers the Resend email confirmation.
- **Security Safeguards**:
  - All API keys (`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`) stay strictly server-side in `process.env` with `.env.example` templates.
  - Per-IP sliding-window rate limiting and payload size caps protect `/api/analyze-workload` and `/api/leads`, alongside a honeypot spam field and strict Zod input validation on every server route.
  - Server-side daily spend tracker enforces a hard $5/day cap on Gemini API usage, and all dynamic data renders via React's safe text bindings.

### Verification, Testing & Documentation Deliverables

- **Automated Tests (Vitest)**: At least 10+ automated tests covering 5+ deterministic cost engine scenarios, 1 explicit non-double-counting waterfall proof test, 2+ AI JSON/Zod extraction validation tests, invalid input handling, missing API key graceful fallback, multi-workload aggregation, and lead validation.
- **CI Pipeline**: GitHub Actions workflow running `npm run lint`, TypeScript check, and `npm test`.
- **Root Documentation**: All 13 required Markdown documents (`README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`), using explicit templates for real-world customer/build records without fabricating quotes or history.
