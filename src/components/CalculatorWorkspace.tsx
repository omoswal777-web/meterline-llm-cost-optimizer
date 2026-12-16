import { Calculator, Moon, Plus, RotateCcw, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEMO_PRESETS, createBlankWorkload } from '../data/presets.ts';
import { calculateOptimizationReport } from '../shared/engine.ts';
import { WorkloadInputSchema } from '../shared/schemas.ts';
import type { OptimizationReport, WorkloadInput } from '../shared/types.ts';
import { AiIntakePanel } from './AiIntakePanel.tsx';
import { LeadCaptureForm } from './LeadCaptureForm.tsx';
import { ResultsDashboard } from './ResultsDashboard.tsx';
import { useToast } from './ToastContext.tsx';
import { WorkloadRowCard } from './WorkloadRowCard.tsx';

const STORAGE_KEY = 'meterline_workloads_v1';

interface CalculatorWorkspaceProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenPublicReport: (reportId: string) => void;
}

export function CalculatorWorkspace({
  theme,
  onToggleTheme,
  onOpenPublicReport,
}: CalculatorWorkspaceProps) {
  const { pushToast } = useToast();

  const [workloads, setWorkloads] = useState<WorkloadInput[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
    return [];
  });

  const [includeCommittedCapacity, setIncludeCommittedCapacity] = useState(true);
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, string>>>(
    {}
  );
  const [calculating, setCalculating] = useState(false);
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [reportUrl, setReportUrl] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore storage quota errors
    }
  }, [workloads]);

  const handleAddBlank = () => {
    setWorkloads((prev) => [...prev, createBlankWorkload(prev.length + 1)]);
  };

  const handleConfirmAiWorkload = (workload: WorkloadInput) => {
    setWorkloads((prev) => [...prev, workload]);
    setReport(null);
    pushToast('Workload added', `${workload.name} is ready for calculation.`, 'success');
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setWorkloads(
      preset.workloads.map((w, idx) => ({
        ...w,
        id: `${w.id}-${Date.now()}-${idx}`,
      }))
    );
    setValidationErrors({});
    setReport(null);
    pushToast('Illustrative demo loaded', preset.description, 'info');
  };

  const handleUpdateWorkload = (updated: WorkloadInput) => {
    setWorkloads((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy[updated.id];
      return copy;
    });
  };

  const handleRemoveWorkload = (id: string) => {
    setWorkloads((prev) => prev.filter((w) => w.id !== id));
    setReport(null);
  };

  const handleClearAll = () => {
    setWorkloads([]);
    setValidationErrors({});
    setReport(null);
  };

  const validateAllWorkloads = (): boolean => {
    const nextErrors: Record<string, Record<string, string>> = {};
    let valid = true;

    for (const w of workloads) {
      const parsed = WorkloadInputSchema.safeParse(w);
      if (!parsed.success) {
        valid = false;
        const fieldMap: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          fieldMap[key] = issue.message;
        }
        nextErrors[w.id] = fieldMap;
      }
    }

    setValidationErrors(nextErrors);
    return valid;
  };

  const runCalculation = async (committedFlag = includeCommittedCapacity) => {
    if (workloads.length === 0) {
      pushToast('Add a workload first', 'Describe a workload or load a demo preset.', 'error');
      return;
    }
    if (!validateAllWorkloads()) {
      pushToast('Check workload inputs', 'Fix highlighted validation errors first.', 'error');
      return;
    }

    setCalculating(true);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workloads,
          includeCommittedCapacity: committedFlag,
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        report?: OptimizationReport;
        reportUrl?: string;
        message?: string;
      };

      if (!response.ok || !data.ok || !data.report) {
        // Deterministic client fallback if backend persistence is temporarily unreachable
        const fallbackId = `ml_local_${Date.now().toString(16)}`;
        const localReport = calculateOptimizationReport(workloads, fallbackId, committedFlag);
        setReport(localReport);
        setReportUrl(`${window.location.origin}/report/${fallbackId}`);
        pushToast(
          'Calculated locally',
          data.message || 'Server storage unavailable; showing deterministic local results.',
          'info'
        );
        return;
      }

      setReport(data.report);
      setReportUrl(
        data.reportUrl || `${window.location.origin}/report/${data.report.reportId}`
      );
      pushToast('Optimization audit complete', 'Shareable report URL is ready.', 'success');
    } catch {
      const fallbackId = `ml_local_${Date.now().toString(16)}`;
      const localReport = calculateOptimizationReport(workloads, fallbackId, committedFlag);
      setReport(localReport);
      setReportUrl(`${window.location.origin}/report/${fallbackId}`);
      pushToast('Calculated locally', 'Using deterministic client fallback.', 'info');
    } finally {
      setCalculating(false);
    }
  };

  const handleToggleCommitted = (nextVal: boolean) => {
    setIncludeCommittedCapacity(nextVal);
    if (report && workloads.length > 0) {
      void runCalculation(nextVal);
    }
  };

  const totalMonthlyRequests = workloads.reduce((sum, w) => sum + (w.monthlyRequests || 0), 0);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Responsive Workspace Sidebar */}
        <aside className="space-y-6 lg:col-span-4 xl:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Audit Workspace
              </h1>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Configured Workloads</span>
                <span className="font-mono font-semibold text-slate-950 dark:text-white">
                  {workloads.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Total Monthly Requests</span>
                <span className="font-mono font-semibold text-slate-950 dark:text-white">
                  {totalMonthlyRequests.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeCommittedCapacity}
                  onChange={(e) => handleToggleCommitted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  Include assumed <strong>20% Committed Capacity</strong> discount (Meterline
                  assumption)
                </span>
              </label>
            </div>
          </div>

          {/* Illustrative Demo Presets */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Illustrative Demo Presets
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              One-click sample scenarios clearly labelled as demo data:
            </p>
            <div className="mt-3 space-y-2">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset.id)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition-colors hover:border-blue-500/50 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-[#070B14] dark:hover:border-blue-500/50 dark:hover:bg-slate-900"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {preset.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="space-y-8 lg:col-span-8 xl:col-span-9">
          <AiIntakePanel
            onConfirmWorkload={handleConfirmAiWorkload}
            onFallbackManual={handleAddBlank}
          />

          {/* Workload Builder List */}
          <section aria-labelledby="workloads-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="workloads-heading"
                  className="font-display text-lg font-bold text-slate-950 dark:text-white"
                >
                  Workload Lines
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  State persists automatically in your browser across reloads
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {workloads.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddBlank}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Workload</span>
                </button>
              </div>
            </div>

            {workloads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0D1424]">
                <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  No workloads configured yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
                  Describe your workload above for Gemini extraction, click one of the illustrative
                  demo presets on the left, or add a workload row manually.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddBlank}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Manual Workload</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset('support-chatbot')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>Load Demo: Support Chatbot</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {workloads.map((w, idx) => (
                  <WorkloadRowCard
                    key={w.id}
                    workload={w}
                    index={idx}
                    errors={validationErrors[w.id] ?? {}}
                    onChange={handleUpdateWorkload}
                    onRemove={handleRemoveWorkload}
                  />
                ))}

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Calculations run deterministically using verified 2026-12-15 rate cards.
                  </p>
                  <button
                    type="button"
                    disabled={calculating}
                    onClick={() => void runCalculation()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                    <span>{calculating ? 'Calculating...' : 'Calculate Savings'}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Results Dashboard & Lead Capture */}
          {calculating && (
            <div className="space-y-4">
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

          {!calculating && report && (
            <div className="space-y-8 border-t border-slate-200 pt-8 dark:border-slate-800">
              <ResultsDashboard
                report={report}
                reportUrl={reportUrl}
                onOpenPublicReport={onOpenPublicReport}
                onJumpToLeadForm={() => {
                  document.getElementById('lead-capture')?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
              <LeadCaptureForm
                reportId={report.reportId}
                alertOnly={report.totals.monthlySavings < 50}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
