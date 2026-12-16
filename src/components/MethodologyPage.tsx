import { ArrowRight, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import {
  MODEL_CATALOG,
  PRICING_VERIFIED_DATE,
  PROVIDER_METADATA,
} from '../shared/catalog.ts';
import { DECLARED_ASSUMPTIONS, OPTIMIZATION_ORDER } from '../shared/engine.ts';
import type { ProviderId } from '../shared/types.ts';

export function MethodologyPage({ onOpenCalculator }: { onOpenCalculator: () => void }) {
  const [providerFilter, setProviderFilter] = useState<'all' | ProviderId>('all');

  const filteredModels =
    providerFilter === 'all'
      ? MODEL_CATALOG
      : MODEL_CATALOG.filter((m) => m.provider === providerFilter);

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
      <section className="border-b border-slate-200 pb-10 dark:border-slate-800">
        <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
          Pricing Methodology · Rate Card Verified {PRICING_VERIFIED_DATE}
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          Deterministic Cost Math & Source-Backed Rate Card
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          All calculations in Meterline are estimates based on published per-million-token pricing
          and declared engineering assumptions. Language models never calculate pricing or savings.
        </p>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]">
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            Sequential Optimization Order
          </h2>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {OPTIMIZATION_ORDER.map((step) => (
              <li
                key={step}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#070B14]"
              >
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]">
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            Declared Assumptions & Availability Rules
          </h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {DECLARED_ASSUMPTIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <span>Run Workload Audit</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Searchable / Filterable Rate Card */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Published Model & Pricing Catalogue
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Prices in USD per 1M tokens · Unavailable features are explicitly marked rather than
              fabricated
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0D1424]">
            <button
              type="button"
              onClick={() => setProviderFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                providerFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All
            </button>
            {(Object.keys(PROVIDER_METADATA) as ProviderId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => setProviderFilter(pid)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  providerFilter === pid
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {PROVIDER_METADATA[pid].label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1424]">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">Model</th>
                <th className="px-4 py-3 font-medium">Tier</th>
                <th className="px-4 py-3 text-right font-medium">Input / 1M</th>
                <th className="px-4 py-3 text-right font-medium">Output / 1M</th>
                <th className="px-4 py-3 text-right font-medium">Cache Read</th>
                <th className="px-4 py-3 text-right font-medium">Batch Discount</th>
                <th className="px-4 py-3 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredModels.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {PROVIDER_METADATA[m.provider].label}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-950 dark:text-white">{m.name}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {m.tier === 'mid_tier'
                      ? 'Mid-tier'
                      : m.tier === 'frontier'
                      ? 'Frontier'
                      : 'Smallest'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">${m.inputPricePer1M.toFixed(3)}</td>
                  <td className="px-4 py-3 text-right font-mono">${m.outputPricePer1M.toFixed(3)}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-400">
                    {m.cacheReadPricePer1M !== null
                      ? `$${m.cacheReadPricePer1M.toFixed(3)}`
                      : 'Unavailable'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-400">
                    {m.batchDiscountRate !== null
                      ? `${Math.round(m.batchDiscountRate * 100)}% off`
                      : 'Unavailable'}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={m.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <span>Docs</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
