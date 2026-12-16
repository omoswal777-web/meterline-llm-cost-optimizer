import { CheckCircle2, Mail, Send } from 'lucide-react';
import React, { useState } from 'react';
import { LeadSubmissionSchema } from '../shared/schemas.ts';
import { useToast } from './ToastContext.tsx';

interface LeadCaptureFormProps {
  reportId: string;
  alertOnly?: boolean;
  heading?: string;
  subheading?: string;
}

const SPEND_BANDS = [
  'Under $500 / month',
  '$500 – $2,500 / month',
  '$2,500 – $10,000 / month',
  '$10,000 – $50,000 / month',
  '$50,000+ / month',
];

export function LeadCaptureForm({
  reportId,
  alertOnly = false,
  heading,
  subheading,
}: LeadCaptureFormProps) {
  const { pushToast } = useToast();
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    setResultMessage(null);

    const parsed = LeadSubmissionSchema.safeParse({
      reportId,
      email,
      companyName,
      jobRole,
      monthlySpendBand,
      alertOnly,
      website,
    });

    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || 'Please check your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json()) as {
        ok: boolean;
        message?: string;
        email?: { delivered: boolean; message: string };
      };

      if (!response.ok || !data.ok) {
        setFieldError(data.message || 'Unable to save report. Please try again.');
        pushToast('Could not save report', data.message, 'error');
        return;
      }

      setSubmitted(true);
      const msg = data.email?.message || 'Report saved and queued for delivery.';
      setResultMessage(msg);
      pushToast(alertOnly ? 'Price-drop alert active' : 'Report saved', msg, 'success');
    } catch {
      setFieldError('Network error submitting form. Please try again.');
      pushToast('Network error', 'Could not reach server.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="lead-capture"
      aria-labelledby="lead-capture-title"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1424]"
    >
      <div className="flex items-start gap-3">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div>
          <h3
            id="lead-capture-title"
            className="font-display text-lg font-semibold text-slate-950 dark:text-white"
          >
            {heading ??
              (alertOnly
                ? 'Sign up for model price-drop alerts'
                : 'Save & email your optimization report')}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {subheading ??
              (alertOnly
                ? 'Your stack is already efficient. Leave your email and we will notify you if provider price cuts unlock new savings.'
                : 'Receive the permanent audit URL by email. Your email and company name are never shown on public report links.')}
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-teal-500/40 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:bg-teal-950/30 dark:text-teal-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          <div>
            <p className="font-medium">Saved successfully</p>
            <p className="mt-0.5 text-xs opacity-90">{resultMessage}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          {/* Honeypot anti-spam field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor={`honeypot-${reportId}`}>Website</label>
            <input
              id={`honeypot-${reportId}`}
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor={`lead-email-${reportId}`}
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Work Email <span className="text-rose-500">*</span>
            </label>
            <input
              id={`lead-email-${reportId}`}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
            />
          </div>

          {!alertOnly && (
            <>
              <div>
                <label
                  htmlFor={`lead-company-${reportId}`}
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Company Name (optional)
                </label>
                <input
                  id={`lead-company-${reportId}`}
                  type="text"
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme AI Labs"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor={`lead-role-${reportId}`}
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Job Role (optional)
                </label>
                <input
                  id={`lead-role-${reportId}`}
                  type="text"
                  maxLength={100}
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  placeholder="VP Engineering / Staff ML Engineer"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor={`lead-band-${reportId}`}
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Monthly LLM Spend Band (optional)
                </label>
                <select
                  id={`lead-band-${reportId}`}
                  value={monthlySpendBand}
                  onChange={(e) => setMonthlySpendBand(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
                >
                  <option value="">Select spend band</option>
                  {SPEND_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {band}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {fieldError && (
            <p role="alert" className="text-xs text-rose-500 sm:col-span-2">
              {fieldError}
            </p>
          )}

          <div className="flex items-center justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Saving...'
                  : alertOnly
                  ? 'Subscribe to Price-Drop Alerts'
                  : 'Email & Save Report'}
              </span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
