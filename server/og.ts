import type { OptimizationReport } from '../src/shared/types.ts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function renderReportOgSvg(report: OptimizationReport | null): string {
  if (!report) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#070B14" />
  <rect x="48" y="48" width="1104" height="534" rx="16" fill="#0D1424" stroke="#1E293B" stroke-width="2" />
  <text x="96" y="140" fill="#3B82F6" font-family="system-ui, sans-serif" font-size="28" font-weight="700">Meterline</text>
  <text x="96" y="250" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="56" font-weight="700">Stop Overpaying for AI APIs.</text>
  <text x="96" y="320" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="28">Deterministic LLM workload optimization across 7 providers.</text>
</svg>`;
  }

  const monthlySavings = escapeXml(formatUsd(report.totals.monthlySavings));
  const annualSavings = escapeXml(formatUsd(report.totals.annualSavings));
  const currentSpend = escapeXml(formatUsd(report.totals.baselineMonthlySpend));
  const optimizedSpend = escapeXml(formatUsd(report.totals.optimizedMonthlySpend));
  const pct = escapeXml(`${report.totals.savingsPct.toFixed(1)}%`);
  const workloadCount = report.workloads.length;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070B14" />
      <stop offset="100%" stop-color="#0B1325" />
    </linearGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#14B8A6" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bgGrad)" />
  <rect x="48" y="48" width="1104" height="534" rx="16" fill="#0D1424" stroke="#1E293B" stroke-width="2" />
  <rect x="48" y="48" width="1104" height="6" fill="url(#accentBar)" />

  <text x="96" y="128" fill="#3B82F6" font-family="system-ui, sans-serif" font-size="26" font-weight="700">Meterline · LLM Cost Audit</text>
  <text x="96" y="210" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="24">Estimated Monthly Savings (${workloadCount} ${workloadCount === 1 ? 'workload' : 'workloads'})</text>
  <text x="96" y="308" fill="#14B8A6" font-family="monospace" font-size="88" font-weight="700">${monthlySavings}/mo</text>
  <text x="96" y="368" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="28" font-weight="600">${pct} reduction · ${annualSavings}/yr projected savings</text>

  <rect x="96" y="424" width="310" height="110" rx="10" fill="#111B30" stroke="#1E293B" />
  <text x="120" y="464" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="18">Current Monthly Spend</text>
  <text x="120" y="508" fill="#F8FAFC" font-family="monospace" font-size="32" font-weight="600">${currentSpend}</text>

  <rect x="430" y="424" width="310" height="110" rx="10" fill="#111B30" stroke="#1E293B" />
  <text x="454" y="464" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="18">Optimised Monthly Spend</text>
  <text x="454" y="508" fill="#3B82F6" font-family="monospace" font-size="32" font-weight="600">${optimizedSpend}</text>

  <rect x="764" y="424" width="340" height="110" rx="10" fill="#111B30" stroke="#1E293B" />
  <text x="788" y="464" fill="#94A3B8" font-family="system-ui, sans-serif" font-size="18">Pricing Verified</text>
  <text x="788" y="508" fill="#E2E8F0" font-family="monospace" font-size="28" font-weight="600">${escapeXml(report.pricingVerifiedAt)}</text>
</svg>`;
}
