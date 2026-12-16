import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { OptimizationReport } from '../shared/types.ts';
import { ResultsDashboard } from './ResultsDashboard.tsx';

interface PublicReportViewProps {
  reportId: string;
  onStartOwnAudit: () => void;
}

export function PublicReportView({ reportId, onStartOwnAudit }: PublicReportViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<OptimizationReport | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/reports/${encodeURIComponent(reportId)}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          ok: boolean;
          report?: OptimizationReport;
          message?: string;
        };
        if (!res.ok || !data.ok || !data.report) {
          throw new Error(data.message || 'Report not found.');
        }
        if (!cancelled) {
          setReport(data.report);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load report.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reportId]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onStartOwnAudit}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Run your own workload audit</span>
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Public read-only report · No personal or company data exposed
        </span>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/50" />
          <div className="grid gap-4 sm:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/50"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/50" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#0D1424]">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-bold text-slate-950 dark:text-white">
            Report unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
          <button
            type="button"
            onClick={onStartOwnAudit}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Calculate New Audit
          </button>
        </div>
      )}

      {!loading && report && (
        <ResultsDashboard
          report={report}
          reportUrl={window.location.href}
          isPublicView
        />
      )}
    </main>
  );
}
