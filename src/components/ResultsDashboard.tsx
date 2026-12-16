import { ArrowUpRight, Check, ChevronDown, ChevronUp, Copy, Info, Share2 } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PROVIDER_METADATA } from '../shared/catalog.ts';
import type { OptimizationReport, WorkloadOptimizationResult } from '../shared/types.ts';
import { useToast } from './ToastContext.tsx';

interface ResultsDashboardProps {
  report: OptimizationReport;
  reportUrl: string;
  isPublicView?: boolean;
  onOpenPublicReport?: (reportId: string) => void;
  onJumpToLeadForm?: () => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
    maximumFractionDigits: amount > 0 && amount < 10 ? 2 : 0,
  }).format(amount);
}

const LEVER_DESCRIPTIONS: Record<string, string> = {
  'Model Downgrade':
    'Step 1: Moves eligible workloads to the lowest-cost model meeting your task & quality constraints.',
  'Prompt Caching':
    'Step 2: Applies verified cache-read discounts and refresh write costs only to repeated prefix tokens.',
  'Batch Processing':
    'Step 3: Applies documented asynchronous batch discounts to remaining post-caching spend.',
  'Intelligent Routing':
    'Step 4: Routes 35% of remaining routine traffic to a task-compatible smallest model without double-counting.',
  'Committed Capacity':
    'Step 5 (Meterline Assumption): Applies an assumed 20% enterprise commitment discount to remaining spend.',
};

export function ResultsDashboard({
  report,
  reportUrl,
  isPublicView = false,
  onOpenPublicReport,
  onJumpToLeadForm,
}: ResultsDashboardProps) {
  const { pushToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [selectedLever, setSelectedLever] = useState<string>('Model Downgrade');
  const [expandedRow, setExpandedRow] = useState<string | null>(
    report.workloads[0]?.workloadId ?? null
  );

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
      pushToast('Report link copied', reportUrl, 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      pushToast('Copy failed', 'Copy the URL from your browser bar.', 'error');
    }
  };

  const comparisonData = report.workloads.map((w) => ({
    name: w.workloadName.length > 18 ? `${w.workloadName.slice(0, 16)}…` : w.workloadName,
    Current: Number(w.baselineMonthlyCost.toFixed(2)),
    Optimised: Number(w.optimizedMonthlyCost.toFixed(2)),
  }));

  const leverData = [
    {
      name: 'Model Downgrade',
      savings: Number(report.totals.levers.modelDowngrade.toFixed(2)),
      color: '#3B82F6',
    },
    {
      name: 'Prompt Caching',
      savings: Number(report.totals.levers.promptCaching.toFixed(2)),
      color: '#14B8A6',
    },
    {
      name: 'Batch Processing',
      savings: Number(report.totals.levers.batchProcessing.toFixed(2)),
      color: '#0EA5E9',
    },
    {
      name: 'Intelligent Routing',
      savings: Number(report.totals.levers.intelligentRouting.toFixed(2)),
      color: '#10B981',
    },
    ...(report.includeCommittedCapacity
      ? [
          {
            name: 'Committed Capacity',
            savings: Number(report.totals.levers.committedCapacity.toFixed(2)),
            color: '#6366F1',
          },
        ]
      : []),
  ];

  const cadenceData = [
    {
      period: 'Monthly Savings',
      Current: Number(report.totals.baselineMonthlySpend.toFixed(2)),
      Optimised: Number(report.totals.optimizedMonthlySpend.toFixed(2)),
      Savings: Number(report.totals.monthlySavings.toFixed(2)),
    },
    {
      period: 'Annual Projection (12x)',
      Current: Number((report.totals.baselineMonthlySpend * 12).toFixed(2)),
      Optimised: Number((report.totals.optimizedMonthlySpend * 12).toFixed(2)),
      Savings: Number(report.totals.annualSavings.toFixed(2)),
    },
  ];

  const highSavings = report.totals.monthlySavings > 1000;
  const lowSavings = report.totals.monthlySavings < 50;

  return (
    <div className="space-y-8">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Audit Complete · Verified pricing {report.pricingVerifiedAt}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
            Deterministic Cost Optimization Results
          </h2>
          <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
            Report ID: {report.reportId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Link Copied' : 'Share Report'}</span>
          </button>

          {!isPublicView && onOpenPublicReport && (
            <button
              type="button"
              onClick={() => onOpenPublicReport(report.reportId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500"
            >
              <span>Public Report View</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 5 Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1424]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Current Monthly Spend</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
            {formatUsd(report.totals.baselineMonthlySpend)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1424]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Optimised Monthly Spend</p>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatUsd(report.totals.optimizedMonthlySpend)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1424]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-teal-600 dark:text-teal-400">
            {formatUsd(report.totals.monthlySavings)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1424]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Annual Savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-teal-600 dark:text-teal-400">
            {formatUsd(report.totals.annualSavings)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1424]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Savings Percentage</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-950 dark:text-white">
            {report.totals.savingsPct.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Conditional High Savings CTA (> $1,000/mo) */}
      {highSavings && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-500/40 bg-blue-50 p-6 dark:bg-blue-950/30">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
              High-Impact Optimization Opportunity (&gt; $1,000/mo)
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-slate-950 dark:text-white">
              Unlock Meterline Committed-Capacity Advisory
            </h3>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              At {formatUsd(report.totals.monthlySavings)}/mo in projected savings, your team
              qualifies for a custom committed-capacity & routing architecture review to validate
              the assumed 20% volume discount with providers.
            </p>
          </div>
          {!isPublicView && onJumpToLeadForm && (
            <button
              type="button"
              onClick={onJumpToLeadForm}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-blue-500"
            >
              <span>Request Capacity Review</span>
              <Copy className="hidden" />
            </button>
          )}
        </div>
      )}

      {/* Conditional Low Savings / Honest Message (< $50/mo) */}
      {lowSavings && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-300 bg-slate-100 p-5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <p className="font-semibold">Your workload is already cost-efficient</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Estimated savings are under $50/month ({formatUsd(report.totals.monthlySavings)}/mo).
              Meterline does not manufacture artificial discounts when your current model tier is
              already close to optimal. Use the price-drop alert form below to get notified if
              providers cut token rates.
            </p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Current vs Optimised Comparison Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
          <h3 className="font-display text-sm font-semibold text-slate-950 dark:text-white">
            Current vs. Optimised Monthly Cost by Workload
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            USD per month computed deterministically from published token prices
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} tickFormatter={(v) => `$${v}`} />
                <RechartsTooltip
                  formatter={(value: unknown) => [formatUsd(Number(value)), '']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Current" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Optimised" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interactive Optimization Breakdown Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-950 dark:text-white">
                Optimization Savings Breakdown by Lever
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Click a lever bar or pill button to inspect sequential execution rules
              </p>
            </div>
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leverData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <RechartsTooltip
                  formatter={(value: unknown) => [formatUsd(Number(value)), 'Monthly Savings']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="savings"
                  radius={[0, 4, 4, 0]}
                  onClick={(entry) => {
                    if (entry && typeof entry.name === 'string') {
                      setSelectedLever(entry.name);
                    }
                  }}
                >
                  {leverData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                      opacity={selectedLever === item.name ? 1 : 0.72}
                      cursor="pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-300">
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {selectedLever}:
            </span>{' '}
            {LEVER_DESCRIPTIONS[selectedLever]}
          </div>
        </div>
      </div>

      {/* Monthly vs Annual Projection + Execution Order */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0D1424]">
          <h3 className="font-display text-sm font-semibold text-slate-950 dark:text-white">
            Monthly vs. Annual Savings Projection
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Projected 12-month impact assuming steady monthly request volume
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cadenceData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} tickFormatter={(v) => `$${v}`} />
                <RechartsTooltip
                  formatter={(value: unknown) => [formatUsd(Number(value)), '']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Current" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Optimised" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Savings" fill="#14B8A6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0D1424]">
          <h3 className="font-display text-sm font-semibold text-slate-950 dark:text-white">
            Order of Applied Optimizations & Why It Matters
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Applying discounts cumulatively rather than adding percentages independently guarantees
            zero double-counting:
          </p>
          <ol className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
            {report.optimizationOrder.map((step) => (
              <li
                key={step}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 leading-relaxed dark:border-slate-800/80 dark:bg-[#070B14]"
              >
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Detailed Workload Comparison Table */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1424]">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white">
            Workload Recommendations & Top Alternatives
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Click any workload row to inspect rationale, trade-offs, and top 3 alternative models
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3 font-medium">Workload</th>
                <th className="px-4 py-3 font-medium">Current Model</th>
                <th className="px-4 py-3 font-medium">Recommended Model</th>
                <th className="px-4 py-3 text-right font-medium">Current Cost</th>
                <th className="px-4 py-3 text-right font-medium">Optimised Cost</th>
                <th className="px-5 py-3 text-right font-medium">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {report.workloads.map((row) => (
                <WorkloadTableRow
                  key={row.workloadId}
                  row={row}
                  isExpanded={expandedRow === row.workloadId}
                  onToggle={() =>
                    setExpandedRow((prev) => (prev === row.workloadId ? null : row.workloadId))
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Declared Assumptions Footer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#090F1D] dark:text-slate-400">
        <p className="font-semibold text-slate-800 dark:text-slate-200">
          Declared Calculation Assumptions
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          {report.assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function WorkloadTableRow({
  row,
  isExpanded,
  onToggle,
}: {
  row: WorkloadOptimizationResult;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
      >
        <td className="px-5 py-3.5 font-medium text-slate-950 dark:text-white">
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span>{row.workloadName}</span>
          </div>
        </td>
        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
          {row.currentModel.name}
        </td>
        <td className="px-4 py-3.5 font-medium text-blue-600 dark:text-blue-400">
          {row.recommendedModel.name}
        </td>
        <td className="px-4 py-3.5 text-right font-mono text-slate-700 dark:text-slate-300">
          {formatUsd(row.baselineMonthlyCost)}
        </td>
        <td className="px-4 py-3.5 text-right font-mono text-slate-950 dark:text-white">
          {formatUsd(row.optimizedMonthlyCost)}
        </td>
        <td className="px-5 py-3.5 text-right font-mono font-semibold text-teal-600 dark:text-teal-400">
          {formatUsd(row.monthlySavings)} ({row.savingsPct.toFixed(1)}%)
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/70 dark:bg-[#070B14]/70">
          <td colSpan={6} className="px-5 py-5">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Recommendation Rationale
                  </p>
                  <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                    {row.explanation}
                  </p>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Recommended Tier:
                  </span>{' '}
                  {row.recommendedModel.tier === 'mid_tier'
                    ? 'Mid-tier'
                    : row.recommendedModel.tier === 'frontier'
                    ? 'Frontier'
                    : 'Smallest'}
                  {' · '}
                  <span>
                    ${row.recommendedModel.inputPricePer1M.toFixed(2)} in / $
                    {row.recommendedModel.outputPricePer1M.toFixed(2)} out per 1M tokens
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Key Trade-offs & Availability
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    {row.tradeOffs.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                    {row.availabilityNotes.map((n) => (
                      <li key={n} className="text-amber-600 dark:text-amber-400">
                        {n}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Top 3 Alternative Models (Base Token Comparison)
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {row.alternatives.map((alt) => (
                    <div
                      key={alt.modelId}
                      className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0D1424]"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {alt.modelName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {PROVIDER_METADATA[alt.provider].label} ·{' '}
                        {alt.tier === 'mid_tier'
                          ? 'Mid-tier'
                          : alt.tier === 'frontier'
                          ? 'Frontier'
                          : 'Smallest'}
                      </p>
                      <p className="mt-2 font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                        {formatUsd(alt.monthlyCost)}/mo
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {alt.tradeOffNote}
                      </p>
                    </div>
                  ))}
                  {row.alternatives.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No additional eligible models meet this workload&apos;s strict constraints.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
