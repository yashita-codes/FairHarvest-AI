import { useEffect, useState } from 'react';
import { ArrowRight, Bot, Calculator, RefreshCw, Scale, Store } from 'lucide-react';
import type {
  CedaApiDiagnostics,
  FarmerProfile,
  MandiPriceRecord,
  MspRecord,
} from '../../types/market';
import { formatINR } from '../../services/earningsService';
import { MandiPriceBarChart } from '../MandiCharts';
import { FarmerProfileForm } from './FarmerProfileForm';

interface OverviewPanelProps {
  profile: FarmerProfile;
  onUpdateProfile: (next: FarmerProfile) => void;
  records: MandiPriceRecord[];
  mspCatalog: MspRecord[];
  savedCount: number;
  latestDate: string;
  sourceMode: 'verified_api' | 'demonstration';
  apiDiagnostics: CedaApiDiagnostics;
  refreshingMarket?: boolean;
  onRefreshMarketData?: () => void;
  onSelectTab: (path: string) => void;
}

export function OverviewPanel({
  profile,
  onUpdateProfile,
  records,
  mspCatalog,
  savedCount,
  latestDate,
  sourceMode,
  apiDiagnostics,
  refreshingMarket = false,
  onRefreshMarketData,
  onSelectTab,
}: OverviewPanelProps) {
  const [chartScope, setChartScope] = useState<'all' | 'district'>('all');

  const cropRecords = records.filter((r) => r.commodity === profile.crop);
  const districtRecords = cropRecords.filter((r) => r.district === profile.district);

  useEffect(() => {
    if (chartScope === 'district' && districtRecords.length === 0) {
      setChartScope('all');
    }
  }, [chartScope, districtRecords.length]);

  const displayRecords = districtRecords.length > 0 ? districtRecords : cropRecords;
  const chartRecords =
    chartScope === 'district' && districtRecords.length > 0 ? districtRecords : cropRecords;

  const avgModal =
    displayRecords.length > 0
      ? Math.round(
          displayRecords.reduce((acc, r) => acc + r.modalPricePerQtl, 0) /
            displayRecords.length
        )
      : null;

  const primaryMsp =
    profile.crop === 'Rice (Paddy)'
      ? mspCatalog.find(
          (m) =>
            m.commodity === 'Rice (Paddy)' &&
            m.category ===
              (profile.riceGrade === 'Grade A' ||
              profile.riceGrade === 'Sona Masoori / Fine' ||
              profile.riceGrade === 'Katarni / Aromatic'
                ? 'Paddy (Grade A)'
                : 'Paddy (Common)')
        )
      : mspCatalog.find((m) => m.commodity === profile.crop);

  return (
    <div className="space-y-6">
      {/* Honest CEDA API & Data Mode Banner */}
      <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="text-stone-700">
          <span
            className={`font-semibold ${
              sourceMode === 'verified_api' ? 'text-[#14532D]' : 'text-stone-900'
            }`}
          >
            {sourceMode === 'verified_api'
              ? 'Verified CEDA Agmarknet Feed Connected'
              : 'CEDA Agmarknet Not Connected · Demonstration Dataset Active'}
          </span>
          <span className="mx-2 text-stone-400">·</span>
          <span>{apiDiagnostics.message}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono tabular-nums text-stone-600">
            Latest record: {latestDate}
          </span>
          {onRefreshMarketData && (
            <button
              type="button"
              onClick={onRefreshMarketData}
              disabled={refreshingMarket}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-[#FAFAF7] px-2.5 py-1 text-xs font-semibold text-stone-800 hover:border-[#14532D] hover:text-[#14532D] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${refreshingMarket ? 'animate-spin' : ''}`}
              />
              Refresh Feed
            </button>
          )}
        </div>
      </div>

      {/* Interactive Guided Selling Journey Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onSelectTab('/dashboard/prices')}
          className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-[#14532D] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-mono font-bold text-[#14532D]">Step 01 · Check Rates</div>
            <div className="mt-0.5 text-sm font-bold text-stone-900">
              Browse {cropRecords.length} {profile.crop} Mandis
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-stone-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('/dashboard/calculator')}
          className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-[#14532D] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-mono font-bold text-[#14532D]">Step 02 · Deduct Costs</div>
            <div className="mt-0.5 text-sm font-bold text-stone-900">
              Run 3-Option Net Profit Engine
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-stone-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('/dashboard/advisor')}
          className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-[#14532D] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-mono font-bold text-amber-800">Step 03 · Verify &amp; Ask</div>
            <div className="mt-0.5 text-sm font-bold text-stone-900">
              Ask FairHarvest AI Advisor
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-stone-400 shrink-0" />
        </button>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-1">
          <div className="text-xs text-stone-500">Active Crop &amp; District</div>
          <div className="font-display text-lg font-bold text-stone-900">{profile.crop}</div>
          <div className="text-xs text-stone-600">
            {profile.district} District ·{' '}
            <span className="font-mono tabular-nums">{profile.availableForSaleQtl} qtl</span> for
            sale
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-1">
          <div className="text-xs text-stone-500">
            {districtRecords.length > 0 ? `${profile.district} Avg Modal` : 'Bihar Avg Modal'}{' '}
            ({sourceMode === 'verified_api' ? 'Verified' : 'Demo Sample'})
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#14532D]">
            {avgModal !== null ? formatINR(avgModal) : 'Unavailable'}
            {avgModal !== null && (
              <span className="text-xs font-sans font-normal text-stone-500"> / qtl</span>
            )}
          </div>
          <div className="text-xs text-stone-600">
            Across {displayRecords.length} {profile.crop} record(s) · {latestDate}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-1">
          <div className="text-xs text-stone-500">Official MSP Reference</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-amber-800">
            {primaryMsp?.mspPerQtl ? formatINR(primaryMsp.mspPerQtl) : 'Not Applicable'}
            {primaryMsp?.mspPerQtl ? (
              <span className="text-xs font-sans font-normal text-stone-500"> / qtl</span>
            ) : null}
          </div>
          <div className="text-xs text-stone-600">
            {primaryMsp ? `${primaryMsp.marketingYear} · Verified CACP/PIB` : 'No central MSP'}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-1">
          <div className="text-xs text-stone-500">Saved Comparisons</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-stone-900">
            {savedCount}
          </div>
          <div className="text-xs text-stone-600">
            Stored locally in this browser ·{' '}
            <button
              type="button"
              onClick={() => onSelectTab('/dashboard/saved')}
              className="font-medium text-[#14532D] hover:underline"
            >
              Review saved
            </button>
          </div>
        </div>
      </div>

      {/* Farmer Input Profile */}
      <FarmerProfileForm profile={profile} onUpdate={onUpdateProfile} compact />

      {/* Chart + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-stone-900">
                {profile.crop} Mandi Modal Prices in Bihar
              </h2>
              <p className="text-xs text-stone-500">
                {sourceMode === 'verified_api'
                  ? 'Verified CEDA Agmarknet market records compared against official MSP benchmark'
                  : 'Demonstration sample dataset — compare modal price against MSP benchmark'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-stone-200 bg-[#FAFAF7] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setChartScope('all')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    chartScope === 'all'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  All Bihar
                </button>
                <button
                  type="button"
                  disabled={districtRecords.length === 0}
                  onClick={() => setChartScope('district')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors disabled:opacity-40 ${
                    chartScope === 'district'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {profile.district} Only
                </button>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('/dashboard/prices')}
                className="text-xs font-semibold text-[#14532D] hover:underline whitespace-nowrap"
              >
                Full table →
              </button>
            </div>
          </div>

          <MandiPriceBarChart
            records={chartRecords}
            mspBenchmark={primaryMsp?.mspPerQtl}
            mspLabel={primaryMsp?.category}
          />
        </div>

        <div className="lg:col-span-4 rounded-xl border border-stone-200 bg-white p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-stone-900">Quick Actions</h2>
          <p className="text-xs text-stone-500">
            Jump directly to your next selling decision step.
          </p>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => onSelectTab('/dashboard/calculator')}
              className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-[#FAFAF7] px-4 py-3 text-left hover:border-[#14532D] transition-colors"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-stone-900">
                <Calculator className="h-4 w-4 text-[#14532D]" />
                Calculate Net Earnings
              </span>
              <ArrowRight className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('/dashboard/prices')}
              className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-[#FAFAF7] px-4 py-3 text-left hover:border-[#14532D] transition-colors"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-stone-900">
                <Store className="h-4 w-4 text-[#14532D]" />
                Compare Bihar Mandis
              </span>
              <ArrowRight className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('/dashboard/insights')}
              className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-[#FAFAF7] px-4 py-3 text-left hover:border-[#14532D] transition-colors"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-stone-900">
                <Scale className="h-4 w-4 text-amber-700" />
                Check MSP &amp; Trends
              </span>
              <ArrowRight className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('/dashboard/advisor')}
              className="flex w-full items-center justify-between rounded-lg bg-[#14532D] px-4 py-3 text-left text-white hover:bg-[#166534] transition-colors"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold">
                <Bot className="h-4 w-4 text-amber-300" />
                Ask FairHarvest Advisor
              </span>
              <ArrowRight className="h-4 w-4 text-emerald-200" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
