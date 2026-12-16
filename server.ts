import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { MODEL_CATALOG, PRICING_VERIFIED_DATE, PROVIDER_METADATA } from './src/shared/catalog.ts';
import { calculateOptimizationReport } from './src/shared/engine.ts';
import {
  AnalyzeWorkloadRequestSchema,
  CreateReportRequestSchema,
  LeadSubmissionSchema,
} from './src/shared/schemas.ts';
import { analyzeWorkloadDescription } from './server/ai.ts';
import { sendReportEmail } from './server/email.ts';
import { renderReportOgSvg } from './server/og.ts';
import { checkRateLimit } from './server/rateLimit.ts';
import {
  getPublicReportById,
  saveLeadSubmission,
  saveOptimizationReport,
} from './server/storage.ts';

dotenv.config();

const PORT = 3000;

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function getAppBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function escapeMetaContent(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, pricingVerifiedAt: PRICING_VERIFIED_DATE });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      pricingVerifiedAt: PRICING_VERIFIED_DATE,
      providers: PROVIDER_METADATA,
      models: MODEL_CATALOG,
    });
  });

  app.post('/api/analyze-workload', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip, 'ai-analyze', 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        fallbackToManual: true,
        message: `Rate limit reached. Try again in ${rate.retryAfterSec}s or enter workload manually.`,
      });
      return;
    }

    const parsed = AnalyzeWorkloadRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        fallbackToManual: false,
        message: parsed.error.issues[0]?.message || 'Invalid workload description.',
      });
      return;
    }

    const outcome = await analyzeWorkloadDescription(parsed.data.description);
    if (!outcome.ok) {
      const status =
        outcome.reason === 'BUDGET_EXCEEDED'
          ? 429
          : outcome.reason === 'MISSING_API_KEY'
          ? 503
          : 502;
      res.status(status).json(outcome);
      return;
    }

    res.json(outcome);
  });

  app.post('/api/reports', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip, 'create-report', 40, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        message: `Too many requests. Try again in ${rate.retryAfterSec}s.`,
      });
      return;
    }

    const parsed = CreateReportRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        message: parsed.error.issues[0]?.message || 'Invalid workload payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    try {
      const reportId = `ml_${crypto.randomBytes(6).toString('hex')}`;
      const report = calculateOptimizationReport(
        parsed.data.workloads,
        reportId,
        parsed.data.includeCommittedCapacity
      );
      const { storage } = await saveOptimizationReport(report);
      const reportUrl = `${getAppBaseUrl(req)}/report/${reportId}`;
      res.status(201).json({ ok: true, report, reportUrl, storage });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to calculate optimization report.',
      });
    }
  });

  app.get('/api/reports/:id', async (req, res) => {
    const id = req.params.id;
    if (!/^ml_[a-f0-9]{12}$/.test(id)) {
      res.status(404).json({ ok: false, message: 'Report not found.' });
      return;
    }
    const report = await getPublicReportById(id);
    if (!report) {
      res.status(404).json({ ok: false, message: 'Report not found.' });
      return;
    }
    res.json({ ok: true, report });
  });

  app.get('/api/og/:id', async (req, res) => {
    const id = req.params.id;
    const report = /^ml_[a-f0-9]{12}$/.test(id) ? await getPublicReportById(id) : null;
    const svg = renderReportOgSvg(report);
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(svg);
  });

  app.post('/api/leads', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip, 'lead-submit', 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        message: `Too many submissions. Please wait ${rate.retryAfterSec}s.`,
      });
      return;
    }

    const parsed = LeadSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        message: parsed.error.issues[0]?.message || 'Invalid submission fields.',
      });
      return;
    }

    const report = await getPublicReportById(parsed.data.reportId);
    if (!report) {
      res.status(404).json({
        ok: false,
        message: 'Referenced report could not be found. Please re-run the calculation.',
      });
      return;
    }

    const leadId = `lead_${crypto.randomBytes(6).toString('hex')}`;
    const { storage } = await saveLeadSubmission(parsed.data, leadId);
    const reportUrl = `${getAppBaseUrl(req)}/report/${report.reportId}`;
    const emailResult = await sendReportEmail({
      toEmail: parsed.data.email,
      report,
      reportUrl,
      alertOnly: parsed.data.alertOnly,
    });

    res.status(201).json({
      ok: true,
      storage,
      email: emailResult,
      reportUrl,
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith('/api/')) {
        next();
        return;
      }
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        template = await injectDynamicReportMeta(url, req, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        if (e instanceof Error) {
          vite.ssrFixStacktrace(e);
        }
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get('*', async (req, res) => {
      let template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      template = await injectDynamicReportMeta(req.originalUrl, req, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meterline server running on http://0.0.0.0:${PORT}`);
  });
}

async function injectDynamicReportMeta(
  url: string,
  req: express.Request,
  html: string
): Promise<string> {
  const match = url.match(/^\/report\/(ml_[a-f0-9]{12})(?:\?|$)/);
  if (!match) {
    return html;
  }

  const report = await getPublicReportById(match[1]);
  if (!report) {
    return html;
  }

  const baseUrl = getAppBaseUrl(req);
  const monthlySavings = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(report.totals.monthlySavings);
  const title = `Meterline Audit: ${monthlySavings}/mo Potential LLM Savings`;
  const desc = `Current spend ${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(report.totals.baselineMonthlySpend)}/mo -> Optimised ${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(report.totals.optimizedMonthlySpend)}/mo (${report.totals.savingsPct.toFixed(1)}% reduction).`;
  const ogImg = `${baseUrl}/api/og/${report.reportId}`;
  const ogUrl = `${baseUrl}/report/${report.reportId}`;

  const dynamicTags = `
    <meta property="og:title" content="${escapeMetaContent(title)}" />
    <meta property="og:description" content="${escapeMetaContent(desc)}" />
    <meta property="og:image" content="${escapeMetaContent(ogImg)}" />
    <meta property="og:url" content="${escapeMetaContent(ogUrl)}" />
    <meta name="twitter:title" content="${escapeMetaContent(title)}" />
    <meta name="twitter:description" content="${escapeMetaContent(desc)}" />
    <meta name="twitter:image" content="${escapeMetaContent(ogImg)}" />
  `;

  return html
    .replace(/<title>.*?<\/title>/, `<title>${escapeMetaContent(title)}</title>`)
    .replace('</head>', `${dynamicTags}\n  </head>`);
}

if (process.env.VITEST !== 'true') {
  startServer();
}
