import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import type { LeadSubmissionInput, OptimizationReport } from '../src/shared/types.ts';

interface StoredLeadRecord extends LeadSubmissionInput {
  id: string;
  createdAt: string;
}

interface LocalStoreShape {
  reports: Record<string, OptimizationReport>;
  leads: StoredLeadRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.meterline-data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function readLocalStore(): LocalStoreShape {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { reports: {}, leads: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalStoreShape;
    return {
      reports: parsed.reports ?? {},
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
    };
  } catch {
    return { reports: {}, leads: [] };
  }
}

function writeLocalStore(data: LocalStoreShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function saveOptimizationReport(
  report: OptimizationReport
): Promise<{ storage: 'supabase' | 'local' }> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('meterline_reports').upsert({
      id: report.reportId,
      payload: report,
      created_at: report.createdAt,
    });
    if (!error) {
      return { storage: 'supabase' };
    }
    console.warn('Supabase report save fallback to local store:', error.message);
  }

  const store = readLocalStore();
  store.reports[report.reportId] = report;
  writeLocalStore(store);
  return { storage: 'local' };
}

export async function getPublicReportById(
  reportId: string
): Promise<OptimizationReport | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('meterline_reports')
      .select('payload')
      .eq('id', reportId)
      .maybeSingle();
    if (!error && data?.payload) {
      return data.payload as OptimizationReport;
    }
  }

  const store = readLocalStore();
  return store.reports[reportId] ?? null;
}

export async function saveLeadSubmission(
  lead: LeadSubmissionInput,
  leadId: string
): Promise<{ storage: 'supabase' | 'local'; record: StoredLeadRecord }> {
  const record: StoredLeadRecord = {
    id: leadId,
    reportId: lead.reportId,
    email: lead.email,
    companyName: lead.companyName || undefined,
    jobRole: lead.jobRole || undefined,
    monthlySpendBand: lead.monthlySpendBand || undefined,
    alertOnly: Boolean(lead.alertOnly),
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('meterline_leads').insert({
      id: record.id,
      report_id: record.reportId,
      email: record.email,
      company_name: record.companyName ?? null,
      job_role: record.jobRole ?? null,
      monthly_spend_band: record.monthlySpendBand ?? null,
      alert_only: record.alertOnly ?? false,
      created_at: record.createdAt,
    });
    if (!error) {
      return { storage: 'supabase', record };
    }
    console.warn('Supabase lead insert fallback to local store:', error.message);
  }

  const store = readLocalStore();
  store.leads.push(record);
  writeLocalStore(store);
  return { storage: 'local', record };
}
