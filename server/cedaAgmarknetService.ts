import fs from 'node:fs';
import type {
  CedaApiDiagnostics,
  HistoricalTrendPoint,
  MandiPriceRecord,
  SupportedCrop,
} from '../src/types/market.ts';

const CEDA_BASE_URL = 'https://api.ceda.ashoka.edu.in/v1';
const METADATA_DISK_CACHE_PATH = '/tmp/fairharvest_ceda_metadata_v1.json';

interface CedaCommodity {
  id: number;
  name: string;
}

interface CedaDistrict {
  district_id: number;
  district_name: string;
}

interface CedaGeography {
  state_id: number;
  state_name: string;
  districts: CedaDistrict[];
}

interface CedaMarket {
  census_state_id: number;
  census_district_id: number;
  market_id: number;
  market_name: string;
}

interface CedaPriceRow {
  date: string;
  commodity_id: number;
  census_state_id: number;
  census_district_id: number;
  market_id: number;
  min_price: number;
  max_price: number;
  modal_price: number;
}

export interface CedaLiveFetchResult {
  connected: boolean;
  records: MandiPriceRecord[];
  trends: Partial<Record<SupportedCrop, HistoricalTrendPoint[]>>;
  diagnostics: CedaApiDiagnostics;
}

interface CachedMetadata {
  fetchedAt: number;
  commodities: CedaCommodity[];
  biharState: CedaGeography;
  marketsByKey: Map<string, CedaMarket[]>;
}

interface CachedPrices {
  fetchedAt: number;
  result: CedaLiveFetchResult;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const METADATA_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const PRICES_TTL_MS = 30 * 60 * 1000; // 30 minutes
const RATE_LIMIT_COOLDOWN_MS = 60 * 1000; // 60 seconds fallback cooldown

let metadataCache: CachedMetadata | null = loadMetadataFromDisk();
let pricesCache: CachedPrices | null = null;
let rateLimitCooldownUntil = 0;
let lastRateLimitResult: CedaLiveFetchResult | null = null;
let inFlightFetch: Promise<CedaLiveFetchResult> | null = null;

function loadMetadataFromDisk(): CachedMetadata | null {
  try {
    if (!fs.existsSync(METADATA_DISK_CACHE_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(METADATA_DISK_CACHE_PATH, 'utf-8')) as {
      fetchedAt: number;
      commodities: CedaCommodity[];
      biharState: CedaGeography;
      marketsEntries: Array<[string, CedaMarket[]]>;
    };
    if (!raw || Date.now() - raw.fetchedAt > METADATA_TTL_MS) return null;
    return {
      fetchedAt: raw.fetchedAt,
      commodities: raw.commodities || [],
      biharState: raw.biharState,
      marketsByKey: new Map<string, CedaMarket[]>(raw.marketsEntries || []),
    };
  } catch {
    return null;
  }
}

function saveMetadataToDisk(cache: CachedMetadata): void {
  try {
    fs.writeFileSync(
      METADATA_DISK_CACHE_PATH,
      JSON.stringify({
        fetchedAt: cache.fetchedAt,
        commodities: cache.commodities,
        biharState: cache.biharState,
        marketsEntries: Array.from(cache.marketsByKey.entries()),
      }),
      'utf-8'
    );
  } catch {
    // Ignore read-only filesystem edge cases
  }
}

const PRIORITY_BIHAR_DISTRICTS = [
  'patna',
  'nalanda',
  'vaishali',
  'bhojpur',
  'buxar',
  'gaya',
  'muzaffarpur',
  'samastipur',
  'rohtas',
  'kaimur',
  'begusarai',
  'bhagalpur',
];

function getCedaApiKey(): string {
  return (process.env.CEDA_API_KEY || '').trim();
}

async function cedaFetchJson<T>(
  endpointPath: string,
  apiKey: string,
  init?: { method?: 'GET' | 'POST'; body?: unknown }
): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  retryAfterSeconds?: number;
  rawSnippet?: string;
  errorMessage?: string;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(`${CEDA_BASE_URL}${endpointPath}`, {
      method: init?.method || 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    const rawSnippet = text.replace(/\s+/g, ' ').slice(0, 200);
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const retryHeader =
        response.headers.get('retry-after') ||
        response.headers.get('x-ratelimit-reset') ||
        response.headers.get('ratelimit-reset');
      const parsedRetry = retryHeader ? Number(retryHeader) : NaN;
      const retryAfterSeconds =
        Number.isFinite(parsedRetry) && parsedRetry > 0 ? Math.ceil(parsedRetry) : undefined;
      const msg =
        (parsed && typeof parsed.message === 'string' && parsed.message) ||
        `CEDA API returned HTTP ${response.status}`;
      return {
        ok: false,
        status: response.status,
        data: null,
        retryAfterSeconds,
        rawSnippet,
        errorMessage: msg,
      };
    }

    if (
      parsed &&
      typeof parsed.status === 'string' &&
      parsed.status.toLowerCase() === 'failure'
    ) {
      const msg =
        typeof parsed.message === 'string'
          ? parsed.message
          : 'CEDA API returned failure status.';
      return { ok: false, status: response.status, data: null, rawSnippet, errorMessage: msg };
    }

    return { ok: true, status: response.status, data: parsed as T, rawSnippet };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'CEDA API request timed out.'
          : err.message
        : 'Network error connecting to CEDA API.';
    return { ok: false, status: 0, data: null, errorMessage: msg };
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractArrayEnvelope<T>(payload: unknown, keys: string[]): T[] | null {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const obj = payload as Record<string, unknown>;
  for (const key of keys) {
    if (Array.isArray(obj[key])) {
      return obj[key] as T[];
    }
  }
  for (const nestedKey of ['output', 'result', 'response', 'data']) {
    const nested = obj[nestedKey];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const nestedObj = nested as Record<string, unknown>;
      for (const key of keys) {
        if (Array.isArray(nestedObj[key])) {
          return nestedObj[key] as T[];
        }
      }
    }
  }
  return null;
}

function matchSupportedCommodities(
  commodities: CedaCommodity[]
): Array<{ crop: SupportedCrop; commodity: CedaCommodity; category: 'Common' | 'Grade A' | 'N/A' }> {
  const matches: Array<{
    crop: SupportedCrop;
    commodity: CedaCommodity;
    category: 'Common' | 'Grade A' | 'N/A';
  }> = [];

  const findBest = (predicates: Array<(name: string) => boolean>): CedaCommodity | undefined => {
    for (const pred of predicates) {
      const found = commodities.find((c) => pred(c.name.toLowerCase()));
      if (found) return found;
    }
    return undefined;
  };

  // Rice / Paddy (primary focus — check both Paddy Common, Paddy Fine/Basmati, and Rice)
  const paddyCommon = findBest([
    (n) => n === 'paddy(dhan)(common)',
    (n) => n.includes('paddy') && n.includes('common'),
    (n) => n === 'paddy(dhan)',
    (n) => n.includes('paddy'),
  ]);
  if (paddyCommon) {
    matches.push({ crop: 'Rice (Paddy)', commodity: paddyCommon, category: 'Common' });
  }

  const riceCommodity = findBest([
    (n) => n === 'rice',
    (n) => n.startsWith('rice(') || n.includes('rice ('),
  ]);
  if (riceCommodity && riceCommodity.id !== paddyCommon?.id) {
    matches.push({ crop: 'Rice (Paddy)', commodity: riceCommodity, category: 'Grade A' });
  }

  const wheat = findBest([(n) => n === 'wheat', (n) => n.includes('wheat')]);
  if (wheat) {
    matches.push({ crop: 'Wheat', commodity: wheat, category: 'N/A' });
  }

  const maize = findBest([(n) => n === 'maize', (n) => n.includes('maize')]);
  if (maize) {
    matches.push({ crop: 'Maize', commodity: maize, category: 'N/A' });
  }

  const potato = findBest([(n) => n === 'potato', (n) => n.includes('potato')]);
  if (potato) {
    matches.push({ crop: 'Potato', commodity: potato, category: 'N/A' });
  }

  return matches;
}

function formatDateYMD(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatShortLabel(ymd: string): string {
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  return `${monthNames[monthIdx] || parts[1]} ${day}`;
}

export async function fetchCedaAgmarknetData(
  forceRefresh = false
): Promise<CedaLiveFetchResult> {
  const apiKey = getCedaApiKey();
  const checkedAt = new Date().toISOString();

  if (!apiKey) {
    return {
      connected: false,
      records: [],
      trends: {},
      diagnostics: {
        provider: 'CEDA Agmarknet API (Ashoka University)',
        baseUrl: CEDA_BASE_URL,
        connected: false,
        hasApiKey: false,
        httpStatus: 401,
        message:
          'CEDA_API_KEY is not configured in environment secrets. Serving clearly labelled Bihar demonstration records.',
        checkedAt,
      },
    };
  }

  if (
    !forceRefresh &&
    pricesCache &&
    Date.now() - pricesCache.fetchedAt < PRICES_TTL_MS
  ) {
    return pricesCache.result;
  }

  if (
    !forceRefresh &&
    Date.now() < rateLimitCooldownUntil &&
    lastRateLimitResult
  ) {
    const remainingMins = Math.max(
      1,
      Math.ceil((rateLimitCooldownUntil - Date.now()) / 60000)
    );
    return {
      ...lastRateLimitResult,
      diagnostics: {
        ...lastRateLimitResult.diagnostics,
        message: `CEDA_API_KEY is configured server-side, but CEDA Agmarknet rate limit (HTTP 429) is active (retry in ~${remainingMins} min). Serving clearly labelled Bihar demonstration records until quota resets.`,
      },
    };
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = runCedaAgmarknetFetch(apiKey, checkedAt);
  try {
    return await inFlightFetch;
  } finally {
    inFlightFetch = null;
  }
}

async function runCedaAgmarknetFetch(
  apiKey: string,
  checkedAt: string
): Promise<CedaLiveFetchResult> {

  // Step 1 & 2: Retrieve valid commodities and Bihar geographies dynamically (cached 6h even across price refreshes)
  let commodities: CedaCommodity[] = [];
  let biharState: CedaGeography | undefined;

  if (
    metadataCache &&
    Date.now() - metadataCache.fetchedAt < METADATA_TTL_MS
  ) {
    commodities = metadataCache.commodities;
    biharState = metadataCache.biharState;
  } else {
    const [commRes, geoRes] = await Promise.all([
      cedaFetchJson<unknown>('/agmarknet/commodities', apiKey),
      cedaFetchJson<unknown>('/agmarknet/geographies', apiKey),
    ]);

    const extractedCommodities = commRes.ok
      ? extractArrayEnvelope<CedaCommodity>(commRes.data, ['commodities', 'data', 'items'])
      : null;

    if (!commRes.ok || !extractedCommodities) {
      const isRateLimited = commRes.status === 429;
      const cooldownSec = commRes.retryAfterSeconds || 60;
      const retryMins = Math.max(1, Math.ceil(cooldownSec / 60));
      const resObj: CedaLiveFetchResult = {
        connected: false,
        records: [],
        trends: {},
        diagnostics: {
          provider: 'CEDA Agmarknet API (Ashoka University)',
          baseUrl: CEDA_BASE_URL,
          connected: false,
          hasApiKey: true,
          httpStatus: commRes.status,
          message: isRateLimited
            ? `CEDA_API_KEY is configured server-side, but CEDA Agmarknet rate limit (HTTP 429) is active (retry in ~${retryMins} min). Serving clearly labelled Bihar demonstration records until quota resets.`
            : (commRes.errorMessage ||
                'Failed to retrieve commodity list from CEDA /agmarknet/commodities.') +
              (commRes.rawSnippet ? ` Body preview: ${commRes.rawSnippet}` : ''),
          checkedAt,
        },
      };
      if (isRateLimited) {
        rateLimitCooldownUntil = Date.now() + Math.min(cooldownSec, 3600) * 1000;
        lastRateLimitResult = resObj;
      }
      return resObj;
    }

    const extractedGeographies = geoRes.ok
      ? extractArrayEnvelope<CedaGeography>(geoRes.data, ['geographies', 'data', 'states', 'items'])
      : null;

    if (!geoRes.ok || !extractedGeographies) {
      const isRateLimited = geoRes.status === 429;
      const cooldownSec = geoRes.retryAfterSeconds || 60;
      const retryMins = Math.max(1, Math.ceil(cooldownSec / 60));
      const resObj: CedaLiveFetchResult = {
        connected: false,
        records: [],
        trends: {},
        diagnostics: {
          provider: 'CEDA Agmarknet API (Ashoka University)',
          baseUrl: CEDA_BASE_URL,
          connected: false,
          hasApiKey: true,
          httpStatus: geoRes.status,
          message: isRateLimited
            ? `CEDA_API_KEY is configured server-side, but CEDA Agmarknet rate limit (HTTP 429) is active (retry in ~${retryMins} min). Serving clearly labelled Bihar demonstration records until quota resets.`
            : (geoRes.errorMessage ||
                'Failed to retrieve geographies from CEDA /agmarknet/geographies.') +
              (geoRes.rawSnippet ? ` Body preview: ${geoRes.rawSnippet}` : ''),
          checkedAt,
        },
      };
      if (isRateLimited) {
        rateLimitCooldownUntil = Date.now() + Math.min(cooldownSec, 3600) * 1000;
        lastRateLimitResult = resObj;
      }
      return resObj;
    }

    commodities = extractedCommodities
      .map((c) => {
        const rec = c as unknown as Record<string, unknown>;
        const id = Number(rec.id ?? rec.commodity_id);
        const name = String(rec.name ?? rec.commodity_name ?? '');
        return { id, name };
      })
      .filter((c) => Number.isFinite(c.id) && c.name.length > 0);

    // Support both nested { state_id, state_name, districts: [...] } and flat rows
    const stateMap = new Map<number, CedaGeography>();

    for (const rawItem of extractedGeographies) {
      const rec = rawItem as unknown as Record<string, unknown>;
      const sId = Number(rec.state_id ?? rec.census_state_id ?? rec.id);
      const sName = String(
        rec.state_name ?? rec.census_state_name ?? rec.name ?? ''
      ).trim();

      if (!Number.isFinite(sId) || !sName) continue;

      const existing = stateMap.get(sId) || {
        state_id: sId,
        state_name: sName,
        districts: [],
      };

      const rawDistrictArray =
        (Array.isArray(rec.districts) && rec.districts) ||
        (Array.isArray(rec.district) && rec.district) ||
        (Array.isArray(rec.district_list) && rec.district_list) ||
        (Array.isArray(rec.census_districts) && rec.census_districts) ||
        null;

      if (rawDistrictArray) {
        for (const d of rawDistrictArray) {
          const dRec = d as Record<string, unknown>;
          const dId = Number(dRec.district_id ?? dRec.census_district_id ?? dRec.id);
          const dName = String(
            dRec.district_name ?? dRec.census_district_name ?? dRec.name ?? ''
          ).trim();
          if (
            Number.isFinite(dId) &&
            dName &&
            !existing.districts.some((x) => x.district_id === dId)
          ) {
            existing.districts.push({ district_id: dId, district_name: dName });
          }
        }
      } else if (rec.district_id !== undefined || rec.census_district_id !== undefined) {
        const dId = Number(rec.district_id ?? rec.census_district_id);
        const dName = String(
          rec.district_name ?? rec.census_district_name ?? ''
        ).trim();
        if (
          Number.isFinite(dId) &&
          dName &&
          !existing.districts.some((x) => x.district_id === dId)
        ) {
          existing.districts.push({ district_id: dId, district_name: dName });
        }
      }

      stateMap.set(sId, existing);
    }

    const normalizedGeos = Array.from(stateMap.values());
    biharState = normalizedGeos.find(
      (g) => g.state_name.toLowerCase() === 'bihar' || g.state_name.toLowerCase().includes('bihar')
    );

    if (!biharState) {
      const sampleStates = normalizedGeos
        .slice(0, 6)
        .map((g) => g.state_name || JSON.stringify(g))
        .join(', ');
      return {
        connected: false,
        records: [],
        trends: {},
        diagnostics: {
          provider: 'CEDA Agmarknet API (Ashoka University)',
          baseUrl: CEDA_BASE_URL,
          connected: false,
          hasApiKey: true,
          httpStatus: 200,
          message: `Bihar state entry was not found in CEDA /agmarknet/geographies (${extractedGeographies.length} entries; sample: ${sampleStates}).`,
          checkedAt,
        },
      };
    }

    metadataCache = {
      fetchedAt: Date.now(),
      commodities,
      biharState,
      marketsByKey: new Map<string, CedaMarket[]>(),
    };
    saveMetadataToDisk(metadataCache);
  }

  const matchedCommodities = matchSupportedCommodities(commodities);
  if (matchedCommodities.length === 0) {
    return {
      connected: false,
      records: [],
      trends: {},
      diagnostics: {
        provider: 'CEDA Agmarknet API (Ashoka University)',
        baseUrl: CEDA_BASE_URL,
        connected: false,
        hasApiKey: true,
        httpStatus: 200,
        message: 'Could not resolve Paddy/Rice, Wheat, Maize, or Potato IDs from CEDA.',
        checkedAt,
        resolvedBiharStateId: biharState.state_id,
      },
    };
  }

  const districtById = new Map<number, string>();
  for (const d of biharState.districts) {
    districtById.set(d.district_id, d.district_name);
  }

  const orderedDistricts = [...biharState.districts].sort((a, b) => {
    const aIdx = PRIORITY_BIHAR_DISTRICTS.findIndex((p) =>
      a.district_name.toLowerCase().includes(p)
    );
    const bIdx = PRIORITY_BIHAR_DISTRICTS.findIndex((p) =>
      b.district_name.toLowerCase().includes(p)
    );
    return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
  });

  // Cache market resolution per commodity to stay fast and respect CEDA rate limits
  const today = new Date();
  const twoYearsAgo = new Date(today.getTime() - 730 * 24 * 60 * 60 * 1000);
  const toDate = formatDateYMD(today);
  const effectiveFromDate = formatDateYMD(twoYearsAgo);

  const marketMap = new Map<number, CedaMarket>();
  const resolvedDistrictIds = new Set<number>();
  const allLiveRecords: MandiPriceRecord[] = [];
  const trendsByCrop: Partial<Record<SupportedCrop, HistoricalTrendPoint[]>> = {};
  let lastPriceError = '';
  let lastPriceHttpStatus = 200;
  let lastRetryAfterSeconds: number | undefined;

  let hitRateLimit = false;

  // Query core priority Bihar districts politely with short pauses to respect CEDA rate limits
  for (const item of matchedCommodities) {
    if (hitRateLimit) break;
    const maxDistricts =
      item.crop === 'Rice (Paddy)' && item.category === 'Common' ? 5 : 2;
    const targetDistricts = orderedDistricts.slice(0, maxDistricts);
    const activeDistrictIds: number[] = [];
    const activeMarketIds: number[] = [];

    for (let i = 0; i < targetDistricts.length; i += 2) {
      if (hitRateLimit) break;
      const batch = targetDistricts.slice(i, i + 2);
      const uncachedBatch = batch.filter(
        (d) => !metadataCache?.marketsByKey.has(`${item.commodity.id}:${d.district_id}`)
      );

      if (uncachedBatch.length > 0) {
        const marketResponses = await Promise.all(
          uncachedBatch.map((dist) =>
            cedaFetchJson<unknown>('/agmarknet/markets', apiKey, {
              method: 'POST',
              body: {
                commodity_id: item.commodity.id,
                state_id: biharState.state_id,
                district_id: dist.district_id,
                indicator: 'price',
              },
            })
          )
        );

        for (let j = 0; j < uncachedBatch.length; j++) {
          const dist = uncachedBatch[j];
          const res = marketResponses[j];
          if (res.status === 429) {
            hitRateLimit = true;
            lastPriceHttpStatus = 429;
            lastRetryAfterSeconds = res.retryAfterSeconds ?? lastRetryAfterSeconds;
            lastPriceError = res.errorMessage || 'Rate limit exceeded (HTTP 429)';
            continue;
          }
          const markets = res.ok
            ? extractArrayEnvelope<CedaMarket>(res.data, ['data', 'markets', 'items']) || []
            : [];
          if (res.ok && metadataCache) {
            metadataCache.marketsByKey.set(`${item.commodity.id}:${dist.district_id}`, markets);
            saveMetadataToDisk(metadataCache);
          }
        }
        await sleep(220);
      }

      for (const dist of batch) {
        const cachedMarkets =
          metadataCache?.marketsByKey.get(`${item.commodity.id}:${dist.district_id}`) || [];
        if (cachedMarkets.length > 0) {
          activeDistrictIds.push(dist.district_id);
          resolvedDistrictIds.add(dist.district_id);
          for (const m of cachedMarkets) {
            if (Number.isFinite(m.market_id) && m.market_name) {
              marketMap.set(m.market_id, m);
              activeMarketIds.push(m.market_id);
            }
          }
        }
      }
    }

    if (hitRateLimit || activeDistrictIds.length === 0 || activeMarketIds.length === 0) {
      continue;
    }

    // Single POST /agmarknet/prices call WITH district_id[] and market_id[] over the 730-day window
    const priceRes = await cedaFetchJson<unknown>('/agmarknet/prices', apiKey, {
      method: 'POST',
      body: {
        commodity_id: item.commodity.id,
        state_id: biharState.state_id,
        district_id: activeDistrictIds,
        market_id: activeMarketIds,
        from_date: effectiveFromDate,
        to_date: toDate,
      },
    });
    await sleep(220);

    const extractedPrices = priceRes.ok
      ? extractArrayEnvelope<CedaPriceRow>(priceRes.data, ['data', 'prices', 'items'])
      : null;

    if (!priceRes.ok) {
      if (priceRes.status === 429) {
        hitRateLimit = true;
        lastRetryAfterSeconds = priceRes.retryAfterSeconds ?? lastRetryAfterSeconds;
      }
      lastPriceHttpStatus = priceRes.status || 502;
      lastPriceError = priceRes.errorMessage || `HTTP ${priceRes.status}`;
      continue;
    }

    if (!extractedPrices || extractedPrices.length === 0) {
      continue;
    }

    const validRows = extractedPrices
      .map((row) => ({
        ...row,
        cleanDate: String(row.date || '').split('T')[0],
      }))
      .filter((row) => Number.isFinite(row.modal_price) && row.modal_price > 0 && row.cleanDate.length > 0)
      .sort((a, b) => b.cleanDate.localeCompare(a.cleanDate));

    // Keep latest record per resolved market (or per district if market_id was aggregated)
    const seenKeys = new Set<string>();
    for (const row of validRows) {
      const hasMarket = Number.isFinite(row.market_id) && row.market_id > 0;
      const hasDistrict = Number.isFinite(row.census_district_id) && row.census_district_id > 0;
      const dedupeKey = hasMarket
        ? `m-${row.market_id}`
        : hasDistrict
          ? `d-${row.census_district_id}`
          : `s-${row.commodity_id}`;

      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const market = hasMarket ? marketMap.get(row.market_id) : undefined;
      const resolvedDistId = hasDistrict
        ? row.census_district_id
        : market?.census_district_id;
      const districtName =
        (resolvedDistId ? districtById.get(resolvedDistId) : undefined) || 'Bihar';
      const mandiName =
        market?.market_name ||
        (hasMarket
          ? `Mandi #${row.market_id}`
          : hasDistrict
            ? `${districtName} District Aggregate`
            : `Bihar State Aggregate`);

      allLiveRecords.push({
        id: `ceda-${row.commodity_id}-${dedupeKey}-${row.cleanDate}`,
        mandiName,
        district: districtName,
        commodity: item.crop,
        variety: item.commodity.name,
        paddyCategory: item.category,
        minPricePerQtl: Math.round(row.min_price || row.modal_price),
        maxPricePerQtl: Math.round(row.max_price || row.modal_price),
        modalPricePerQtl: Math.round(row.modal_price),
        reportingDate: row.cleanDate,
        dataSource: 'CEDA Agmarknet API (Ashoka University)',
        recordType: 'verified_official',
        cedaIds: {
          commodityId: row.commodity_id,
          stateId: row.census_state_id || biharState.state_id,
          districtId: resolvedDistId || 0,
          marketId: row.market_id || 0,
        },
      });
    }

    // Build chronological trend points per crop (averaged by reporting date across active Bihar mandis)
    if (!trendsByCrop[item.crop] && validRows.length > 0) {
      const byDate = new Map<
        string,
        { modals: number[]; mins: number[]; maxes: number[]; sampleMandi: string; sampleDistrict: string }
      >();
      for (const row of validRows) {
        const market = Number.isFinite(row.market_id) ? marketMap.get(row.market_id) : undefined;
        const resolvedDistId = Number.isFinite(row.census_district_id)
          ? row.census_district_id
          : market?.census_district_id;
        const distName =
          (resolvedDistId ? districtById.get(resolvedDistId) : undefined) || 'Bihar';
        const entry = byDate.get(row.cleanDate) || {
          modals: [],
          mins: [],
          maxes: [],
          sampleMandi: market?.market_name || `${distName} Mandi`,
          sampleDistrict: distName,
        };
        entry.modals.push(row.modal_price);
        entry.mins.push(row.min_price || row.modal_price);
        entry.maxes.push(row.max_price || row.modal_price);
        byDate.set(row.cleanDate, entry);
      }

      const sortedDates = Array.from(byDate.keys()).sort().slice(-12);
      trendsByCrop[item.crop] = sortedDates.map((d) => {
        const g = byDate.get(d)!;
        const avgModal = Math.round(g.modals.reduce((a, b) => a + b, 0) / g.modals.length);
        const minVal = Math.round(Math.min(...g.mins));
        const maxVal = Math.round(Math.max(...g.maxes));
        return {
          date: d,
          label: formatShortLabel(d),
          modalPricePerQtl: avgModal,
          minPricePerQtl: minVal,
          maxPricePerQtl: maxVal,
          mandiName: g.modals.length > 1 ? `Bihar Avg (${g.modals.length} quotes)` : g.sampleMandi,
          district: g.sampleDistrict,
          recordType: 'verified_official',
        };
      });
    }
  }

  const cooldownMs = lastRetryAfterSeconds
    ? Math.min(lastRetryAfterSeconds, 3600) * 1000
    : RATE_LIMIT_COOLDOWN_MS;
  const retryMins = Math.max(1, Math.ceil(cooldownMs / 60000));

  const connected = allLiveRecords.length > 0;
  const result: CedaLiveFetchResult = {
    connected,
    records: allLiveRecords,
    trends: trendsByCrop,
    diagnostics: {
      provider: 'CEDA Agmarknet API (Ashoka University)',
      baseUrl: CEDA_BASE_URL,
      connected,
      hasApiKey: true,
      httpStatus: connected ? 200 : lastPriceHttpStatus,
      message: connected
        ? `Connected to CEDA Agmarknet API. Retrieved ${allLiveRecords.length} live Bihar market records across ${marketMap.size} resolved markets.`
        : lastPriceHttpStatus === 429
          ? `CEDA_API_KEY is configured server-side, but CEDA Agmarknet rate limit (HTTP 429) is active (retry in ~${retryMins} min). Serving clearly labelled Bihar demonstration records until quota resets.`
          : lastPriceError
            ? `CEDA API authenticated, but price query failed: ${lastPriceError}`
            : `CEDA API authenticated (State ID ${biharState.state_id}, ${biharState.districts.length} districts, ${marketMap.size} markets), but returned 0 Bihar price records for ${effectiveFromDate} to ${toDate}.`,
      checkedAt,
      resolvedBiharStateId: biharState.state_id,
      resolvedCommodities: matchedCommodities.map((m) => ({
        crop: m.crop,
        id: m.commodity.id,
        name: m.commodity.name,
      })),
      resolvedDistrictCount: Math.max(resolvedDistrictIds.size, biharState.districts.length),
      resolvedMarketCount: marketMap.size,
      liveRecordCount: allLiveRecords.length,
      dateRangeUsed: { fromDate: effectiveFromDate, toDate },
    },
  };

  if (connected) {
    pricesCache = { fetchedAt: Date.now(), result };
  } else if (lastPriceHttpStatus === 429) {
    rateLimitCooldownUntil = Date.now() + cooldownMs;
    lastRateLimitResult = result;
  }

  return result;
}
