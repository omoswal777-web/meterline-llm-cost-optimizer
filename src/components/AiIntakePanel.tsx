import { AlertCircle, Check, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import {
  PROVIDER_METADATA,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  getModelsByProvider,
} from '../shared/catalog.ts';
import type {
  ExtractedWorkloadDraft,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadInput,
} from '../shared/types.ts';

interface AiIntakePanelProps {
  onConfirmWorkload: (workload: WorkloadInput) => void;
  onFallbackManual: () => void;
}

export function AiIntakePanel({ onConfirmWorkload, onFallbackManual }: AiIntakePanelProps) {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState(false);
  const [draft, setDraft] = useState<ExtractedWorkloadDraft | null>(null);

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setFallbackNotice(false);
    if (description.trim().length < 10) {
      setErrorMsg('Please enter at least 10 characters describing your AI workload.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/analyze-workload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        draft?: ExtractedWorkloadDraft;
        fallbackToManual?: boolean;
        message?: string;
      };

      if (!response.ok || !data.ok || !data.draft) {
        setErrorMsg(data.message || 'Could not extract workload automatically.');
        setFallbackNotice(Boolean(data.fallbackToManual));
        return;
      }

      setDraft(data.draft);
    } catch {
      setErrorMsg('Network error contacting the extraction endpoint. You can enter fields manually.');
      setFallbackNotice(true);
    } finally {
      setLoading(false);
    }
  };

  const updateDraftField = <K extends keyof ExtractedWorkloadDraft>(
    key: K,
    value: ExtractedWorkloadDraft[K]
  ) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      if (key === 'provider') {
        const models = getModelsByProvider(value as ProviderId);
        if (models.length > 0 && !models.some((m) => m.id === next.modelId)) {
          next.modelId = models[0].id;
        }
      }
      return next;
    });
  };

  const handleConfirm = () => {
    if (!draft) return;
    onConfirmWorkload({
      id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: draft.name.trim() || 'Extracted Workload',
      provider: draft.provider,
      modelId: draft.modelId,
      monthlyRequests: Math.max(1, Math.round(draft.monthlyRequests)),
      avgInputTokens: Math.max(1, Math.round(draft.avgInputTokens)),
      avgOutputTokens: Math.max(0, Math.round(draft.avgOutputTokens)),
      taskType: draft.taskType,
      qualityRequirement: draft.qualityRequirement,
      repeatedPrefixPct: Math.min(95, Math.max(0, draft.repeatedPrefixPct)),
      batchEligiblePct: Math.min(100, Math.max(0, draft.batchEligiblePct)),
    });
    setDraft(null);
    setDescription('');
  };

  const isInferred = (field: string) => draft?.inferredFields.includes(field) ?? false;

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="ai-intake-heading"
            className="font-display text-base font-semibold text-slate-950 dark:text-white"
          >
            Describe your workload in plain English
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gemini extracts structured fields for your review before any deterministic math runs.
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Review required before calculation
        </span>
      </div>

      <div className="mt-4">
        <label htmlFor="workload-nl-input" className="sr-only">
          Workload description
        </label>
        <textarea
          id="workload-nl-input"
          rows={3}
          maxLength={2500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your AI workload in simple English. Example: We run a customer support chatbot using GPT models with 50,000 requests monthly, around 2,000 input tokens and 500 output tokens per request."
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-slate-400">
            {description.length} / 2500 chars
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Analysing Workload...' : 'Analyse My Workload'}</span>
          </button>
        </div>
      </div>

      {loading && (
        <div
          aria-label="Extracting workload fields"
          className="mt-5 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800"
        >
          <div className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{errorMsg}</span>
          </div>
          {fallbackNotice && (
            <button
              type="button"
              onClick={onFallbackManual}
              className="rounded-md border border-amber-600/40 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
            >
              Add Manual Workload
            </button>
          )}
        </div>
      )}

      {draft && (
        <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Review extracted workload before adding
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {draft.notes || 'Fields marked "Inferred" were estimated from your description. Edit any value before confirming.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft(null)}
              aria-label="Discard extracted workload"
              className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Workload Name</span>
                {isInferred('name') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => updateDraftField('name', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Provider</span>
                {isInferred('provider') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <select
                value={draft.provider}
                onChange={(e) => updateDraftField('provider', e.target.value as ProviderId)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              >
                {(Object.keys(PROVIDER_METADATA) as ProviderId[]).map((pid) => (
                  <option key={pid} value={pid}>
                    {PROVIDER_METADATA[pid].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Model</span>
                {isInferred('modelId') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <select
                value={draft.modelId}
                onChange={(e) => updateDraftField('modelId', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              >
                {getModelsByProvider(draft.provider).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Requests / month</span>
                {isInferred('monthlyRequests') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <input
                type="number"
                min={1}
                value={draft.monthlyRequests}
                onChange={(e) => updateDraftField('monthlyRequests', Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Avg Input Tokens</span>
                {isInferred('avgInputTokens') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <input
                type="number"
                min={1}
                value={draft.avgInputTokens}
                onChange={(e) => updateDraftField('avgInputTokens', Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Avg Output Tokens</span>
                {isInferred('avgOutputTokens') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <input
                type="number"
                min={0}
                value={draft.avgOutputTokens}
                onChange={(e) => updateDraftField('avgOutputTokens', Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Task Type</span>
                {isInferred('taskType') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <select
                value={draft.taskType}
                onChange={(e) => updateDraftField('taskType', e.target.value as TaskType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              >
                {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((t) => (
                  <option key={t} value={t}>
                    {TASK_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Quality Requirement</span>
                {isInferred('qualityRequirement') && (
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    Inferred
                  </span>
                )}
              </label>
              <select
                value={draft.qualityRequirement}
                onChange={(e) =>
                  updateDraftField('qualityRequirement', e.target.value as QualityRequirement)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
              >
                {(Object.keys(QUALITY_REQUIREMENT_LABELS) as QualityRequirement[]).map((q) => (
                  <option key={q} value={q}>
                    {QUALITY_REQUIREMENT_LABELS[q]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Prefix %</span>
                  {isInferred('repeatedPrefixPct') && (
                    <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      Inferred
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  min={0}
                  max={95}
                  value={draft.repeatedPrefixPct}
                  onChange={(e) => updateDraftField('repeatedPrefixPct', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Batch %</span>
                  {isInferred('batchEligiblePct') && (
                    <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      Inferred
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.batchEligiblePct}
                  onChange={(e) => updateDraftField('batchEligiblePct', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Confirm & Add Workload</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
