import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  DEMONSTRATION_MANDI_RECORDS,
  DEMONSTRATION_TRENDS,
  OFFICIAL_MSP_CATALOG,
  SUPPORTED_CROPS,
} from './src/data/biharMarketData.ts';
import { fetchCedaAgmarknetData } from './server/cedaAgmarknetService.ts';
import type {
  HistoricalTrendPoint,
  MandiPriceRecord,
  MarketDatasetResponse,
  MspRecord,
  SellingOptionCalculated,
  SupportedCrop,
} from './src/types/market.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

interface RouteMeta {
  title: string;
  description: string;
  robots: string;
  canonicalPath: string;
}

function getRouteMeta(urlPath: string): RouteMeta {
  const cleanPath = urlPath.split('?')[0].replace(/\/+$/, '') || '/';

  if (cleanPath.startsWith('/dashboard')) {
    return {
      title: 'Farmer Workspace – FairHarvest AI',
      description:
        'Private farmer market intelligence workspace for comparing Bihar mandi prices, net earnings, and MSP benchmarks.',
      robots: 'noindex, nofollow',
      canonicalPath: '/dashboard',
    };
  }

  if (cleanPath === '/guides') {
    return {
      title: 'Bihar Rice Mandi & MSP Guides – FairHarvest AI',
      description:
        'Learn how modal price works, how official paddy MSP applies in Bihar, and how transport costs affect farmer net earnings.',
      robots: 'index, follow',
      canonicalPath: '/guides',
    };
  }

  return {
    title: 'FairHarvest AI – Bihar Rice Mandi Prices & Profit Calculator',
    description:
      'Compare rice mandi prices in Bihar, calculate net earnings after transport and fees, and check paddy MSP benchmarks with FairHarvest AI.',
    robots: 'index, follow',
    canonicalPath: '/',
  };
}

function injectSeoMeta(html: string, req: Request): string {
  const meta = getRouteMeta(req.originalUrl || req.url);
  const baseUrl = getBaseUrl(req);
  const canonicalUrl = `${baseUrl}${meta.canonicalPath}`;
  const ogImageUrl = `${baseUrl}/src/assets/images/hero_bihar_harvest_1796452804347.jpg`;
  const verificationToken = (process.env.GOOGLE_SITE_VERIFICATION || '').trim();

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
    );

  if (verificationToken) {
    updated = updated.replace(
      '</head>',
      `  <meta name="google-site-verification" content="${escapeHtmlAttr(verificationToken)}" />\n  </head>`
    );
  }

  return updated;
}

interface AdvisorRequestBody {
  question?: unknown;
  farmerProfile?: {
    district?: string;
    crop?: string;
    harvestedQuantityQtl?: number;
    availableForSaleQtl?: number;
    riceGrade?: string;
  };
  activeMandiRecords?: MandiPriceRecord[];
  calculatedOptions?: SellingOptionCalculated[];
  mspRecords?: MspRecord[];
  dataSourceMode?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Technical SEO: robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /guides',
        'Disallow: /dashboard',
        'Disallow: /dashboard/',
        'Disallow: /api/',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  // Technical SEO: sitemap.xml (public indexable pages only)
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const urls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${baseUrl}/guides`, priority: '0.8', changefreq: 'monthly' },
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeHtmlAttr(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Live CEDA Agmarknet dataset endpoint with honest demonstration fallback
  app.get('/api/market-prices', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const cedaResult = await fetchCedaAgmarknetData(forceRefresh);

    if (cedaResult.connected && cedaResult.records.length > 0) {
      const liveCrops = new Set(cedaResult.records.map((r) => r.commodity));
      const fallbackDemoRecords = DEMONSTRATION_MANDI_RECORDS.filter(
        (r) => !liveCrops.has(r.commodity)
      );
      const combinedRecords = [...cedaResult.records, ...fallbackDemoRecords];

      const mergedTrends = {} as Record<SupportedCrop, HistoricalTrendPoint[]>;
      for (const crop of SUPPORTED_CROPS) {
        const liveSeries = cedaResult.trends[crop];
        mergedTrends[crop] =
          liveSeries && liveSeries.length > 0 ? liveSeries : DEMONSTRATION_TRENDS[crop];
      }

      const latestDate = combinedRecords
        .map((r) => r.reportingDate)
        .sort()
        .reverse()[0];

      const payload: MarketDatasetResponse = {
        sourceMode: 'verified_api',
        liveApiConnected: true,
        sourceNote:
          fallbackDemoRecords.length > 0
            ? `Connected to CEDA Agmarknet API (${cedaResult.records.length} live Bihar records for ${Array.from(liveCrops).join(', ')}). Crops without live arrivals in the queried window remain clearly labelled as Demonstration Samples.`
            : `Connected to CEDA Agmarknet API (${cedaResult.records.length} live verified Bihar market records).`,
        latestDate,
        records: combinedRecords,
        trends: mergedTrends,
        mspCatalog: OFFICIAL_MSP_CATALOG,
        apiDiagnostics: cedaResult.diagnostics,
      };
      res.json(payload);
      return;
    }

    const latestDate = DEMONSTRATION_MANDI_RECORDS.map((r) => r.reportingDate)
      .sort()
      .reverse()[0];

    const payload: MarketDatasetResponse = {
      sourceMode: 'demonstration',
      liveApiConnected: false,
      sourceNote: cedaResult.diagnostics.message,
      latestDate,
      records: DEMONSTRATION_MANDI_RECORDS,
      trends: DEMONSTRATION_TRENDS,
      mspCatalog: OFFICIAL_MSP_CATALOG,
      apiDiagnostics: cedaResult.diagnostics,
    };
    res.json(payload);
  });

  // Safe diagnostic endpoint to verify CEDA Agmarknet connectivity without leaking secrets
  app.get('/api/ceda/status', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const cedaResult = await fetchCedaAgmarknetData(forceRefresh);

    res.json({
      liveApiConnected: cedaResult.connected,
      apiDiagnostics: cedaResult.diagnostics,
      sampleVerifiedRecords: cedaResult.records.slice(0, 5),
    });
  });

  // Server-side FairHarvest Advisor (Gemini API)
  app.post('/api/advisor', async (req: Request, res: Response) => {
    const body = (req.body || {}) as AdvisorRequestBody;
    const rawQuestion = typeof body.question === 'string' ? body.question.trim() : '';

    if (!rawQuestion) {
      res.status(400).json({ error: 'Please enter a question for FairHarvest Advisor.' });
      return;
    }
    if (rawQuestion.length > 1200) {
      res.status(400).json({ error: 'Question must be 1,200 characters or fewer.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'FairHarvest Advisor requires a configured GEMINI_API_KEY in Settings > Secrets. All market comparisons and deterministic profit calculations continue to work locally.',
      });
      return;
    }

    const contextSummary = {
      dataSourceMode: body.dataSourceMode || 'demonstration',
      farmerProfile: body.farmerProfile || {},
      mspReferences: (body.mspRecords || []).slice(0, 6),
      mandiRecords: (body.activeMandiRecords || []).slice(0, 12),
      netEarningsComparison: (body.calculatedOptions || []).slice(0, 3),
    };

    const systemInstruction = `You are FairHarvest Advisor, an agricultural market assistant helping small and marginal farmers in Bihar, India understand market options clearly in simple, respectful English.

Strict accuracy and transparency rules:
1. Base every number on the supplied JSON context (farmerProfile, mandiRecords, netEarningsComparison, mspReferences). Never invent mandi prices, buyers, or transport rates.
2. All financial arithmetic in netEarningsComparison was already computed deterministically. Cite those exact rupee (₹) and quintal figures when explaining results.
3. Explicitly distinguish verified facts (official Government of India MSP rates) from demonstration sample records (when dataSourceMode is "demonstration") and user-entered offers or estimates.
4. Clearly note any missing details that could change a farmer's actual return (e.g., grain moisture deduction, unentered transport distance, weighing/cleaning fees, or PACS procurement eligibility).
5. Never promise or guarantee future price increases or claim certainty about future market trends.
6. Keep responses structured, concise (under 240 words), and practical for a farmer deciding where to sell.`;

    const promptContents = `Farmer Question: ${rawQuestion}\n\nSupplied Market & Calculation Context:\n${JSON.stringify(contextSummary, null, 2)}`;

    const isTransientGeminiError = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      return /503|502|500|UNAVAILABLE|high demand|overloaded|timed out|ECONNRESET|fetch failed/i.test(
        msg
      );
    };

    const callModelWithRetry = async (
      model: string,
      useThinkingLow: boolean,
      maxAttempts: number
    ): Promise<string> => {
      let lastErr: unknown;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: promptContents,
            config: {
              systemInstruction,
              ...(useThinkingLow
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
          const text = (response.text || '').trim();
          if (text) return text;
          throw new Error('Empty response returned by Gemini model.');
        } catch (err) {
          lastErr = err;
          if (attempt < maxAttempts && isTransientGeminiError(err)) {
            await new Promise((r) => setTimeout(r, 800 * attempt));
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    };

    try {
      let answer = '';
      try {
        answer = await callModelWithRetry('gemini-4-hydrogen', true, 2);
      } catch (primaryErr) {
        if (isTransientGeminiError(primaryErr)) {
          answer = await callModelWithRetry('gemini-3.1-flash-lite', false, 2);
        } else {
          throw primaryErr;
        }
      }

      res.json({ answer });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
      res.status(502).json({
        error: `FairHarvest Advisor could not complete your request: ${message}`,
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const injectedHtml = injectSeoMeta(rawHtml, req);
        const transformed = await vite.transformIndexHtml(req.originalUrl, injectedHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        res.status(500).end('Server failed to render application.');
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use((req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(404).send('Build output not found.');
        return;
      }
      const rawHtml = fs.readFileSync(indexPath, 'utf-8');
      const injectedHtml = injectSeoMeta(rawHtml, req);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(injectedHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FairHarvest AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
