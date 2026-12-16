import { Resend } from 'resend';
import type { OptimizationReport } from '../src/shared/types.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface EmailSendResult {
  delivered: boolean;
  mode: 'resend' | 'preview';
  message: string;
}

export async function sendReportEmail(params: {
  toEmail: string;
  report: OptimizationReport;
  reportUrl: string;
  alertOnly?: boolean;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'Meterline <reports@meterline.app>';

  if (!apiKey) {
    return {
      delivered: false,
      mode: 'preview',
      message:
        'Saved successfully. Configure RESEND_API_KEY on the server to dispatch live transactional emails.',
    };
  }

  const resend = new Resend(apiKey);
  const { report, reportUrl, alertOnly } = params;
  const safeUrl = escapeHtml(reportUrl);
  const monthlySavings = formatUsd(report.totals.monthlySavings);
  const annualSavings = formatUsd(report.totals.annualSavings);
  const currentSpend = formatUsd(report.totals.baselineMonthlySpend);
  const optimizedSpend = formatUsd(report.totals.optimizedMonthlySpend);

  const subject = alertOnly
    ? 'Meterline Price-Drop Alert & LLM Cost Audit Saved'
    : `Your Meterline LLM Cost Audit: ${monthlySavings}/mo potential savings`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff;">
      <h1 style="font-size: 20px; margin: 0 0 12px;">Meterline LLM Cost Audit</h1>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        ${
          alertOnly
            ? 'Your workload audit is saved and you are subscribed to model price-drop alerts.'
            : 'Here is the summary of your deterministic LLM cost optimization report:'
        }
      </p>
      <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; background: #f8fafc;">
        <p style="margin: 0 0 8px; font-size: 14px;"><strong>Current Monthly Spend:</strong> ${escapeHtml(currentSpend)}</p>
        <p style="margin: 0 0 8px; font-size: 14px;"><strong>Optimised Monthly Spend:</strong> ${escapeHtml(optimizedSpend)}</p>
        <p style="margin: 0 0 8px; font-size: 14px;"><strong>Estimated Monthly Savings:</strong> ${escapeHtml(monthlySavings)} (${report.totals.savingsPct.toFixed(1)}%)</p>
        <p style="margin: 0; font-size: 14px;"><strong>Estimated Annual Savings:</strong> ${escapeHtml(annualSavings)}</p>
      </div>
      <p style="margin: 20px 0;">
        <a href="${safeUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 14px; font-weight: 600;">
          View Full Interactive Report
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b;">
        All figures are deterministic estimates based on published provider pricing verified on ${escapeHtml(report.pricingVerifiedAt)} and declared Meterline assumptions.
      </p>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [params.toEmail],
      subject,
      html,
    });

    if (error) {
      return {
        delivered: false,
        mode: 'preview',
        message: `Report saved, but email delivery failed: ${error.message}`,
      };
    }

    return {
      delivered: true,
      mode: 'resend',
      message: `Report link sent to ${params.toEmail}.`,
    };
  } catch (err) {
    return {
      delivered: false,
      mode: 'preview',
      message:
        err instanceof Error
          ? `Report saved, email dispatch failed: ${err.message}`
          : 'Report saved, email dispatch unavailable.',
    };
  }
}
