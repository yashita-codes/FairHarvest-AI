import { useEffect, useState } from 'react';
import { AlertCircle, Scale, TrendingUp } from 'lucide-react';
import { SUPPORTED_CROPS } from '../../data/biharMarketData';
import { formatINR } from '../../services/earningsService';
import type {
  FarmerProfile,
  HistoricalTrendPoint,
  MandiPriceRecord,
  MspRecord,
  SupportedCrop,
} from '../../types/market';
import { HistoricalTrendChart } from '../MandiCharts';

interface MarketInsightsPanelProps {
  profile: FarmerProfile;
  records: MandiPriceRecord[];
  trends: Record<SupportedCrop, HistoricalTrendPoint[]>;
  mspCatalog: MspRecord[];
  latestDate: string;
  sourceMode: 'verified_api' | 'demonstration';
}

export function MarketInsightsPanel({
  profile,
  records,
  trends,
  mspCatalog,
  latestDate,
  sourceMode,
}: MarketInsightsPanelProps) {
  const [selectedCrop, setSelectedCrop] = useState<SupportedCrop>(profile.crop);

  useEffect(() => {
    setSelectedCrop(profile.crop);
  }, [profile.crop]);

  const cropMspList = mspCatalog.filter((m) => m.commodity === selectedCrop);
  const primaryMsp =
    selectedCrop === 'Rice (Paddy)'
      ? cropMspList.find((m) =>
          profile.riceGrade === 'Grade A' ||
          profile.riceGrade === 'Sona Masoori / Fine' ||
          profile.riceGrade === 'Katarni / Aromatic'
            ? m.category === 'Paddy (Grade A)'
            : m.category === 'Paddy (Common)'
        ) || cropMspList[0]
      : cropMspList[0];

  const cropRecords = records.filter((r) => r.commodity === selectedCrop);
  const matchingCategoryRecords =
    selectedCrop === 'Rice (Paddy)' && primaryMsp
      ? cropRecords.filter((r) =>
          primaryMsp.category.includes('Grade A')
            ? r.paddyCategory === 'Grade A'
            : r.paddyCategory === 'Common'
        )
      : cropRecords;

  const evalRecords =
    matchingCategoryRecords.length > 0 ? matchingCategoryRecords : cropRecords;

  const avgModal =
    evalRecords.length > 0
      ? Math.round(
          evalRecords.reduce((acc, r) => acc + r.modalPricePerQtl, 0) / evalRecords.length
        )
      : null;

  const trendSeries = trends[selectedCrop] || [];
  const trendPrices = trendSeries.map((p) => p.modalPricePerQtl);
  const highestRecorded = trendPrices.length > 0 ? Math.max(...trendPrices) : null;
  const lowestRecorded = trendPrices.length > 0 ? Math.min(...trendPrices) : null;
  const periodChange =
    trendSeries.length >= 2
      ? trendSeries[trendSeries.length - 1].modalPricePerQtl -
        trendSeries[0].modalPricePerQtl
      : null;
  const periodChangePct =
    periodChange !== null && trendSeries[0].modalPricePerQtl > 0
      ? Math.round((periodChange / trendSeries[0].modalPricePerQtl) * 1000) / 10
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            MSP Comparison &amp; Market Trend Analysis
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Official Government MSP references paired with historical modal price trends.
          </p>
        </div>

        {/* Interactive Crop Selector */}
        <div
          role="tablist"
          aria-label="Select crop for insights"
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white p-1"
        >
          {SUPPORTED_CROPS.map((crop) => {
            const active = selectedCrop === crop;
            return (
              <button
                key={crop}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCrop(crop)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {crop}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: Verified Official MSP Comparison */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-amber-700" />
            <h2 className="font-display text-lg font-bold text-stone-900">
              Official Minimum Support Price (MSP) Benchmark — {selectedCrop}
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#14532D]">
            Verified Government Reference
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cropMspList.map((msp) => {
            const diffVsAvgModal =
              msp.mspPerQtl !== null && avgModal !== null
                ? avgModal - msp.mspPerQtl
                : null;

            return (
              <div
                key={`${msp.commodity}-${msp.category}`}
                className="rounded-xl border border-stone-200 bg-[#FAFAF7] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-stone-900">{msp.category}</div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Season: {msp.season} · Marketing Year: {msp.marketingYear}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    {msp.mspPerQtl !== null ? (
                      <div className="text-xl font-bold text-[#14532D]">
                        {formatINR(msp.mspPerQtl)}
                        <span className="text-xs font-sans font-normal text-stone-500">
                          {' '}
                          / qtl
                        </span>
                      </div>
                    ) : (
                      <div className="text-sm font-bold text-stone-600">
                        Unavailable (No MSP)
                      </div>
                    )}
                  </div>
                </div>

                {msp.status === 'verified' && msp.mspPerQtl !== null && avgModal !== null ? (
                  <div className="rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-stone-600">
                      {sourceMode === 'verified_api' ? 'Verified' : 'Demo Sample'} Avg Mandi
                      Modal ({formatINR(avgModal)}/qtl) vs. MSP:
                    </span>
                    <span
                      className={`font-mono tabular-nums font-bold ${
                        (diffVsAvgModal ?? 0) >= 0 ? 'text-emerald-800' : 'text-red-700'
                      }`}
                    >
                      {(diffVsAvgModal ?? 0) >= 0
                        ? `+${formatINR(diffVsAvgModal || 0)}/qtl above MSP`
                        : `${formatINR(diffVsAvgModal || 0)}/qtl below MSP`}
                    </span>
                  </div>
                ) : null}

                <div className="text-[11px] text-stone-600 leading-relaxed space-y-1">
                  <div>
                    <span className="font-semibold text-stone-800">Source:</span>{' '}
                    {msp.officialSource}
                  </div>
                  <p>{msp.disclaimer}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/50 p-3.5 text-xs text-stone-700">
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            MSP does not guarantee that every farmer or private mandi buyer will purchase at that
            rate. Procurement at MSP occurs through designated government agencies / Bihar PACS
            subject to Fair Average Quality (FAQ) moisture, refraction, and active procurement dates.
          </p>
        </div>
      </section>

      {/* Section 2: Market Trend Analysis */}
      <section className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#14532D]" />
            <h2 className="font-display text-lg font-bold text-stone-900">
              Historical Modal Price Trend — {selectedCrop}
            </h2>
          </div>
          <span
            className={`text-xs font-medium ${
              trendSeries[0]?.recordType === 'verified_official'
                ? 'text-[#14532D]'
                : 'text-amber-800'
            }`}
          >
            {trendSeries[0]?.recordType === 'verified_official'
              ? `Verified CEDA Agmarknet Historical Series · Latest: ${
                  trendSeries[trendSeries.length - 1]?.date || latestDate
                }`
              : `Demonstration Historical Series · Data freshness: ${latestDate}`}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
            <div className="text-xs text-stone-500">
              {trendSeries.length >= 2
                ? `Period Change (${trendSeries[0].label} → ${
                    trendSeries[trendSeries.length - 1].label
                  })`
                : 'Period Change'}
            </div>
            <div
              className={`mt-1 font-mono tabular-nums text-xl font-bold ${
                (periodChange ?? 0) >= 0 ? 'text-[#14532D]' : 'text-red-700'
              }`}
            >
              {periodChange !== null
                ? `${periodChange >= 0 ? '+' : ''}${formatINR(periodChange)}/qtl (${
                    periodChange >= 0 ? '+' : ''
                  }${periodChangePct}%)`
                : 'N/A'}
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
            <div className="text-xs text-stone-500">Highest Modal in Period</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-stone-900">
              {highestRecorded !== null ? `${formatINR(highestRecorded)}/qtl` : 'N/A'}
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
            <div className="text-xs text-stone-500">Lowest Modal in Period</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-bold text-stone-900">
              {lowestRecorded !== null ? `${formatINR(lowestRecorded)}/qtl` : 'N/A'}
            </div>
          </div>
        </div>

        <HistoricalTrendChart
          points={trendSeries}
          cropName={selectedCrop}
          mspBenchmark={primaryMsp?.mspPerQtl}
        />

        <p className="text-xs text-stone-500">
          {trendSeries[0]?.recordType === 'verified_official'
            ? 'Note: Series points above are aggregated from verified CEDA Agmarknet reporting dates across resolved Bihar markets. Past price movements do not guarantee future price levels.'
            : 'Note: Historical figures above are clearly marked as demonstration time-series data for educational and planning purposes. Past price movements do not promise or guarantee future price increases.'}
        </p>
      </section>
    </div>
  );
}
