import { ArrowRight, ChevronDown, Layers, ShieldCheck, Sliders, TrendingDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppRoute } from './Navbar.tsx';

interface LandingPageProps {
  onStartCalculator: () => void;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

const ILLUSTRATIVE_WATERFALL = [
  { label: 'Current Baseline (GPT-4o)', amount: 425, pct: 100, tone: 'bg-slate-400 dark:bg-slate-600' },
  { label: 'Model Downgrade (GPT-5 mini)', amount: 75, pct: 18, tone: 'bg-blue-500' },
  { label: 'Prompt Caching (60% prefix)', amount: 58, pct: 14, tone: 'bg-teal-500' },
  { label: 'Intelligent Routing (35% easy)', amount: 49, pct: 11.5, tone: 'bg-teal-400' },
  { label: 'Committed Capacity (20% assumed)', amount: 39, pct: 9, tone: 'bg-emerald-400' },
];

const SUPPORTED_PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Mistral',
  'DeepSeek',
  'Groq',
  'Together AI',
];

const FAQS = [
  {
    q: 'Does an AI model calculate my prices or savings?',
    a: 'No. Gemini is used solely to extract structured workload parameters from plain-English descriptions for your review. Every dollar figure is computed by a deterministic TypeScript waterfall engine using published per-million-token pricing.',
  },
  {
    q: 'How does Meterline prevent double-counting discounts?',
    a: 'Optimizations run strictly in sequence: Model Downgrade sets the new base rate, Prompt Caching applies only to repeated prefix tokens on that model, Batch Processing applies to the remaining post-caching cost, Intelligent Routing scales against the effective post-batch rate, and Committed Capacity applies to the final remainder.',
  },
  {
    q: 'What happens if I omit an API key or prefer manual entry?',
    a: 'You never need to enter provider API keys. If the server-side Gemini intake service is unconfigured or unavailable, the calculator automatically falls back to manual workload entry and one-click demo presets.',
  },
  {
    q: 'Are my email or company details exposed on shareable reports?',
    a: 'Never. Public report URLs (/report/unique-id) display only workload optimization metrics, model recommendations, and methodology notes. Email addresses and company details remain private in lead storage.',
  },
];

export function LandingPage({ onStartCalculator, onNavigate }: LandingPageProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % ILLUSTRATIVE_WATERFALL.length);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-50 via-white to-slate-50 py-16 md:py-24 dark:border-slate-800/80 dark:from-[#070B14] dark:via-[#0A1120] dark:to-[#070B14]">
        <div className="mx-auto grid max-w-6xl items-stretch gap-12 px-6 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-blue-600 dark:text-blue-400">
              Deterministic LLM Infrastructure Audit · Verified 2026-12-15
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-slate-950 text-balance dark:text-white">
              Stop Overpaying for AI APIs.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 md:text-lg dark:text-slate-300">
              Discover smarter model choices, optimise your LLM workloads and reduce your monthly AI
              infrastructure costs.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartCalculator}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
              >
                <span>Calculate My Savings</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                See How It Works
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>No login required</span>
              <span aria-hidden="true">·</span>
              <span>7 AI providers covered</span>
              <span aria-hidden="true">·</span>
              <span>Zero double-counting math</span>
            </div>
          </div>

          {/* Animated Illustrative Cost-Saving Visualization */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424] lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sequential Optimization Waterfall
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Illustrative example · 50k req/mo support chat (2k in / 500 out)
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-teal-600 dark:text-teal-400">
                  Illustrative
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {ILLUSTRATIVE_WATERFALL.map((step, idx) => {
                  const isHighlighted = idx === activeStep;
                  return (
                    <div
                      key={step.label}
                      onMouseEnter={() => setActiveStep(idx)}
                      className={`rounded-lg px-3 py-2.5 transition-colors duration-150 ${
                        isHighlighted
                          ? 'bg-slate-100/90 dark:bg-slate-800/70'
                          : 'bg-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {step.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-950 dark:text-white">
                          ${step.amount}/mo
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${step.tone}`}
                          style={{ width: `${step.pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">
                Illustrative monthly spend reduction
              </span>
              <span className="font-mono text-sm font-semibold text-teal-600 dark:text-teal-400">
                $425 → $39/mo (90.8%)
              </span>
            </div>
          </div>
        </div>

        {/* Supported Providers Strip */}
        <div className="mx-auto mt-14 max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 border-t border-slate-200 pt-8 dark:border-slate-800/80">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Published pricing catalogue across 7 providers
            </span>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {SUPPORTED_PROVIDERS.map((provider) => (
                <span
                  key={provider}
                  className="font-display text-sm font-semibold tracking-tight text-slate-700 dark:text-slate-300"
                >
                  {provider}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Illustrative Savings Statistics Strip */}
      <section className="border-b border-slate-200 bg-white py-10 dark:border-slate-800/80 dark:bg-[#090F1D]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Illustrative Savings Benchmarks
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Illustrative scenarios computed from published 2026-12-15 provider rate cards
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Support Chat (GPT-4o → GPT-5 mini)
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
                82.4%
              </p>
              <p className="mt-1 text-xs text-teal-600 dark:text-teal-400">
                Illustrative token downgrade
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                RAG Prefix Caching (70% shared prompt)
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
                59.8%
              </p>
              <p className="mt-1 text-xs text-teal-600 dark:text-teal-400">
                Illustrative cache-read savings
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nightly Extraction (24h Batch API)
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
                50.0%
              </p>
              <p className="mt-1 text-xs text-teal-600 dark:text-teal-400">
                Documented vendor batch rate
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hybrid Query Routing (35% simple)
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
                28.5%
              </p>
              <p className="mt-1 text-xs text-teal-600 dark:text-teal-400">
                Illustrative tiered routing
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl text-balance dark:text-white">
              How Meterline audits your inference bill
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Three transparent stages from plain-English workload intake to an executive-ready cost
              breakdown.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
              <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                01. Describe or enter workloads
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Structured intake with review
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Paste a plain-English description for Gemini extraction or add workload rows
                manually. Any inferred fields are flagged for confirmation before math runs.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
              <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                02. Sequential waterfall engine
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Deterministic pricing rules
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Our TypeScript engine evaluates model tier fit, cache write/read overhead, batch
                eligibility, and routing sequentially so savings never double-count.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
              <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                03. Compare & share report
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Instant PII-free audit URL
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Inspect top three alternatives and trade-offs per workload, then share a public
                report link or email the audit to your engineering team.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Asymmetric Grid */}
      <section
        id="product"
        className="border-y border-slate-200 bg-slate-100/60 py-16 md:py-20 dark:border-slate-800/80 dark:bg-[#090F1D]"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl text-balance dark:text-white">
              Built for engineering precision, not inflated estimates
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              If your workload is already efficient or a provider lacks batch pricing, Meterline
              tells you plainly instead of inventing savings.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-2 dark:border-slate-800 dark:bg-[#0D1424]">
              <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Strict non-double-counting optimization order
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Naive calculators add a 70% downgrade, 50% batch discount, and 80% cache savings
                together. Meterline applies each lever sequentially to the remaining balance so your
                projected monthly bill matches reality.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]">
              <ShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Verified pricing & trade-offs
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every model entry cites its vendor pricing URL, context limit, cache-write
                multiplier, and explicit availability flags.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]">
              <Sliders className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Quality-constrained routing
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Lock critical tasks to frontier models or let Meterline evaluate mid-tier and nano
                alternatives with clear capability trade-offs.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-2 dark:border-slate-800 dark:bg-[#0D1424]">
              <TrendingDown className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                Executive-ready reports with zero PII exposure
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Generate a unique shareable audit URL immediately after calculation, complete with
                dynamic Open Graph savings cards and optional Resend email delivery.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing & Methodology Callout */}
      <section id="pricing" className="py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-8 rounded-xl border border-slate-200 bg-white p-8 md:grid-cols-2 dark:border-slate-800 dark:bg-[#0D1424]">
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Self-Serve Audit
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white">
                $0 · Free Workload Calculator
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Unlimited multi-workload audits, AI natural-language intake, deterministic
                waterfall charts, and instant shareable public report links with no login required.
              </p>
              <button
                type="button"
                onClick={onStartCalculator}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
              >
                <span>Open Calculator</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="border-t border-slate-200 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0 dark:border-slate-800">
              <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                Transparent Math
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white">
                Published Rate Card & Assumptions
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Inspect every model price, cache-write surcharge, batch availability status, and
                routing assumption before trusting a single recommendation.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('methodology')}
                className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Read Pricing Methodology</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-200 bg-slate-100/50 py-16 md:py-20 dark:border-slate-800/80 dark:bg-[#090F1D]">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-500 sm:text-base dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 pr-8 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
