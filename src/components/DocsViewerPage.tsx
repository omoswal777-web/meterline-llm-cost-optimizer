import { BookOpen } from 'lucide-react';
import { useState } from 'react';

interface DocSection {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: 'architecture',
    title: 'System Architecture & Data Flow',
    summary:
      'Meterline separates natural-language extraction (server-side Gemini Interactions API) from deterministic pricing calculation (shared TypeScript waterfall engine).',
    bullets: [
      'Frontend: React 19 + TypeScript + Tailwind CSS v4 + Recharts.',
      'Backend: Express server exposing /api/analyze-workload, /api/reports, /api/leads, and /api/og/:id.',
      'Persistence: Supabase (meterline_reports & meterline_leads) with automatic local JSON fallback when env vars are unset.',
      'Email: Resend transactional email dispatch for saved reports and price-drop alerts.',
    ],
  },
  {
    id: 'ai-prompts',
    title: 'AI Workload Extraction & Safety Guardrails',
    summary:
      'Gemini (gemini-4-hydrogen) converts plain-English descriptions into structured JSON validated by Zod before the user ever runs a calculation.',
    bullets: [
      'Hard $5.00/day estimated AI spend cap enforced on the server.',
      '15 requests / 15 minutes per-IP sliding-window rate limit on /api/analyze-workload.',
      '12-second request timeout with structured manual-entry fallback.',
      'Inferred fields are flagged explicitly in the review UI for user confirmation.',
    ],
  },
  {
    id: 'tiers',
    title: 'Model Tiers & Task Eligibility',
    summary:
      'Models across 7 providers are grouped into Frontier (rank 3), Mid-tier (rank 2), and Smallest (rank 1), constrained by context window and task fitness.',
    bullets: [
      'Must stay frontier: evaluates Frontier models only.',
      'Good enough is fine: evaluates Mid-tier and Frontier models.',
      'Cheapest that works: evaluates Smallest, Mid-tier, and Frontier (agentic tasks hold a Mid-tier floor).',
      'Context guard: candidates whose context window is smaller than input + output tokens are excluded.',
    ],
  },
  {
    id: 'security',
    title: 'Privacy, Rate Limits & Public Reports',
    summary:
      'Shareable audit reports (/report/:id) are strictly PII-free and include dynamic SVG Open Graph previews.',
    bullets: [
      'Email addresses, company names, and job roles are stored separately and never returned by GET /api/reports/:id.',
      'Lead submissions include Zod email validation, 64KB JSON limit, honeypot spam field, and 10 req / 15m IP rate limit.',
      'All API keys remain exclusively on the server in process.env.',
    ],
  },
];

export function DocsViewerPage({ onOpenCalculator }: { onOpenCalculator: () => void }) {
  const [activeId, setActiveId] = useState(DOC_SECTIONS[0].id);
  const current = DOC_SECTIONS.find((s) => s.id === activeId) ?? DOC_SECTIONS[0];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Meterline Engineering Documentation
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-950 dark:text-white">
            Architecture, Prompts & Model Specifications
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenCalculator}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
        >
          Open Calculator
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="space-y-1.5 lg:col-span-4">
          {DOC_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveId(sec.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                sec.id === activeId
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{sec.title}</span>
            </button>
          ))}
        </aside>

        <article className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-[#0D1424]">
          <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
            {current.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {current.summary}
          </p>
          <ul className="mt-5 list-disc space-y-2.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {current.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Full Markdown documentation (README.md, ARCHITECTURE.md, PRICING_SOURCES.md,
            MODEL_TIERS.md, PROMPTS.md, GTM.md, UNIT_ECONOMICS.md, TESTS.md, METRICS.md, and
            project templates) is included at the repository root.
          </p>
        </article>
      </div>
    </main>
  );
}
