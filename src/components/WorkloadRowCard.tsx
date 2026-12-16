import { Trash2 } from 'lucide-react';
import {
  PROVIDER_METADATA,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  getModelById,
  getModelsByProvider,
} from '../shared/catalog.ts';
import type { ProviderId, QualityRequirement, TaskType, WorkloadInput } from '../shared/types.ts';
import { HelpTooltip } from './Tooltip.tsx';

interface WorkloadRowCardProps {
  workload: WorkloadInput;
  index: number;
  errors: Record<string, string>;
  onChange: (updated: WorkloadInput) => void;
  onRemove: (id: string) => void;
}

export function WorkloadRowCard({
  workload,
  index,
  errors,
  onChange,
  onRemove,
}: WorkloadRowCardProps) {
  const providerModels = getModelsByProvider(workload.provider);
  const selectedModel = getModelById(workload.modelId);

  const handleProviderChange = (provider: ProviderId) => {
    const models = getModelsByProvider(provider);
    const nextModelId = models.some((m) => m.id === workload.modelId)
      ? workload.modelId
      : models[0]?.id ?? '';
    onChange({ ...workload, provider, modelId: nextModelId });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1424]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="min-w-0 flex-1">
            <label htmlFor={`wl-name-${workload.id}`} className="sr-only">
              Workload name
            </label>
            <input
              id={`wl-name-${workload.id}`}
              type="text"
              value={workload.name}
              onChange={(e) => onChange({ ...workload, name: e.target.value })}
              placeholder="e.g., Support Chatbot"
              className="w-full max-w-sm rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-sm font-semibold text-slate-950 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-white dark:hover:border-slate-700 dark:focus:bg-[#070B14]"
            />
            {errors.name && <p className="mt-0.5 text-xs text-rose-500">{errors.name}</p>}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {selectedModel && (
            <span className="hidden font-mono text-xs text-slate-500 sm:inline dark:text-slate-400">
              ${selectedModel.inputPricePer1M.toFixed(2)} in · ${selectedModel.outputPricePer1M.toFixed(2)} out / 1M
            </span>
          )}
          <button
            type="button"
            onClick={() => onRemove(workload.id)}
            aria-label={`Remove ${workload.name}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-800 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor={`provider-${workload.id}`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            1. Provider
          </label>
          <select
            id={`provider-${workload.id}`}
            value={workload.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          >
            {(Object.keys(PROVIDER_METADATA) as ProviderId[]).map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDER_METADATA[pid].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`model-${workload.id}`}
            className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>2. Current Model</span>
            <HelpTooltip
              label="Model tier info"
              text="Includes flagship, mid-tier, and smallest models from each provider's published 2026-12-15 rate card."
            />
          </label>
          <select
            id={`model-${workload.id}`}
            value={workload.modelId}
            onChange={(e) => onChange({ ...workload, modelId: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.tier === 'mid_tier' ? 'Mid-tier' : m.tier === 'frontier' ? 'Flagship' : 'Smallest'})
              </option>
            ))}
          </select>
          {errors.modelId && <p className="mt-1 text-xs text-rose-500">{errors.modelId}</p>}
        </div>

        <div>
          <label
            htmlFor={`requests-${workload.id}`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            3. Requests / month
          </label>
          <input
            id={`requests-${workload.id}`}
            type="number"
            min={1}
            value={workload.monthlyRequests}
            onChange={(e) =>
              onChange({ ...workload, monthlyRequests: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          />
          {errors.monthlyRequests && (
            <p className="mt-1 text-xs text-rose-500">{errors.monthlyRequests}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`in-tok-${workload.id}`}
            className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>4. Avg Input Tokens / req</span>
            <HelpTooltip
              label="Input token explanation"
              text="Average prompt tokens sent per call, including system prompt, RAG context, and user turn."
            />
          </label>
          <input
            id={`in-tok-${workload.id}`}
            type="number"
            min={1}
            value={workload.avgInputTokens}
            onChange={(e) =>
              onChange({ ...workload, avgInputTokens: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          />
          {errors.avgInputTokens && (
            <p className="mt-1 text-xs text-rose-500">{errors.avgInputTokens}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`out-tok-${workload.id}`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            5. Avg Output Tokens / req
          </label>
          <input
            id={`out-tok-${workload.id}`}
            type="number"
            min={0}
            value={workload.avgOutputTokens}
            onChange={(e) =>
              onChange({ ...workload, avgOutputTokens: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          />
          {errors.avgOutputTokens && (
            <p className="mt-1 text-xs text-rose-500">{errors.avgOutputTokens}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`task-${workload.id}`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            6. Task Type
          </label>
          <select
            id={`task-${workload.id}`}
            value={workload.taskType}
            onChange={(e) => onChange({ ...workload, taskType: e.target.value as TaskType })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          >
            {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((t) => (
              <option key={t} value={t}>
                {TASK_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`quality-${workload.id}`}
            className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>7. Quality Requirement</span>
            <HelpTooltip
              label="Quality constraint info"
              text="Must stay frontier restricts downgrade candidates to flagship models; Good enough evaluates mid-tier models; Cheapest evaluates nano/smallest tiers."
            />
          </label>
          <select
            id={`quality-${workload.id}`}
            value={workload.qualityRequirement}
            onChange={(e) =>
              onChange({
                ...workload,
                qualityRequirement: e.target.value as QualityRequirement,
              })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          >
            {(Object.keys(QUALITY_REQUIREMENT_LABELS) as QualityRequirement[]).map((q) => (
              <option key={q} value={q}>
                {QUALITY_REQUIREMENT_LABELS[q]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`prefix-${workload.id}`}
            className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>8. Repeated Prefix %</span>
            <HelpTooltip
              label="Prompt caching prefix info"
              text="Share of input tokens that stay identical across requests (system instructions, few-shot examples, shared docs) eligible for prompt caching."
            />
          </label>
          <input
            id={`prefix-${workload.id}`}
            type="number"
            min={0}
            max={95}
            value={workload.repeatedPrefixPct}
            onChange={(e) =>
              onChange({ ...workload, repeatedPrefixPct: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          />
          {errors.repeatedPrefixPct && (
            <p className="mt-1 text-xs text-rose-500">{errors.repeatedPrefixPct}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`batch-${workload.id}`}
            className="flex items-center text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            <span>9. Batch-Eligible % (24h SLA)</span>
            <HelpTooltip
              label="Batch API eligibility info"
              text="Percentage of requests that can run asynchronously within 24 hours to capture documented Batch API discounts where supported."
            />
          </label>
          <input
            id={`batch-${workload.id}`}
            type="number"
            min={0}
            max={100}
            value={workload.batchEligiblePct}
            onChange={(e) =>
              onChange({ ...workload, batchEligiblePct: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
          />
          {errors.batchEligiblePct && (
            <p className="mt-1 text-xs text-rose-500">{errors.batchEligiblePct}</p>
          )}
        </div>
      </div>
    </div>
  );
}
