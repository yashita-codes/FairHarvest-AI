import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { BIHAR_DISTRICTS, SUPPORTED_CROPS } from '../../data/biharMarketData';
import { formatINR } from '../../services/earningsService';
import {
  filterAndSortMandiRecords,
  getRecordTypeLabel,
} from '../../services/marketDataService';
import type {
  BiharDistrict,
  CedaApiDiagnostics,
  FarmerProfile,
  MandiPriceRecord,
  MspRecord,
  RecordDataType,
  SupportedCrop,
} from '../../types/market';
import { MandiPriceBarChart } from '../MandiCharts';

interface MarketPricesPanelProps {
  profile: FarmerProfile;
  records: MandiPriceRecord[];
  userOffers: MandiPriceRecord[];
  mspCatalog: MspRecord[];
  latestDate: string;
  sourceMode: 'verified_api' | 'demonstration';
  apiDiagnostics: CedaApiDiagnostics;
  refreshingMarket?: boolean;
  onRefreshMarketData?: () => void;
  onAddUserOffer: (offer: MandiPriceRecord) => void;
  onRemoveUserOffer: (id: string) => void;
  onSendToCalculator: (record: MandiPriceRecord, slotIndex?: number) => void;
}

export function MarketPricesPanel({
  profile,
  records,
  userOffers,
  mspCatalog,
  latestDate,
  sourceMode,
  apiDiagnostics,
  refreshingMarket = false,
  onRefreshMarketData,
  onAddUserOffer,
  onRemoveUserOffer,
  onSendToCalculator,
}: MarketPricesPanelProps) {
  const [selectedCrop, setSelectedCrop] = useState<SupportedCrop | 'All'>(profile.crop);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [selectedRecordType, setSelectedRecordType] = useState<RecordDataType | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<
    'modal_desc' | 'modal_asc' | 'date_desc' | 'distance_asc'
  >('modal_desc');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCrop(profile.crop);
  }, [profile.crop]);

  // Local Trader Offer Form state
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerBuyerName, setOfferBuyerName] = useState('');
  const [offerDistrict, setOfferDistrict] = useState<BiharDistrict>(profile.district);
  const [offerCrop, setOfferCrop] = useState<SupportedCrop>(profile.crop);
  const [offerVariety, setOfferVariety] = useState('Local Farm-Gate Offer');
  const [offerPrice, setOfferPrice] = useState('2220');
  const [offerDistance, setOfferDistance] = useState('0');
  const [offerError, setOfferError] = useState('');

  useEffect(() => {
    if (!showOfferForm) {
      setOfferDistrict(profile.district);
      setOfferCrop(profile.crop);
    }
  }, [profile.district, profile.crop, showOfferForm]);

  const combinedRecords = useMemo(() => [...userOffers, ...records], [userOffers, records]);

  const districtFilterOptions = useMemo(() => {
    const base = new Set<string>(BIHAR_DISTRICTS.filter((d) => d !== 'Other'));
    for (const r of combinedRecords) {
      if (r.district && r.district !== 'Other') {
        base.add(r.district);
      }
    }
    return [...Array.from(base).sort(), 'Other'];
  }, [combinedRecords]);

  const filteredRecords = useMemo(
    () =>
      filterAndSortMandiRecords(combinedRecords, {
        crop: selectedCrop,
        district: selectedDistrict,
        recordType: selectedRecordType,
        searchQuery,
        sortBy,
      }),
    [combinedRecords, selectedCrop, selectedDistrict, selectedRecordType, searchQuery, sortBy]
  );

  const activeMsp =
    selectedCrop !== 'All'
      ? mspCatalog.find((m) => m.commodity === selectedCrop && m.mspPerQtl !== null)
      : undefined;

  const handleOfferSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOfferError('');
    const priceNum = Number(offerPrice);
    const distNum = Number(offerDistance);

    if (!offerBuyerName.trim()) {
      setOfferError('Enter a buyer or trader label (e.g. Village Aggregator).');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setOfferError('Quoted price must be greater than ₹0 per quintal.');
      return;
    }
    if (!Number.isFinite(distNum) || distNum < 0) {
      setOfferError('Distance cannot be negative.');
      return;
    }

    const newOffer: MandiPriceRecord = {
      id: `user-offer-${Date.now()}`,
      mandiName: offerBuyerName.trim(),
      district: offerDistrict,
      commodity: offerCrop,
      variety: offerVariety.trim() || 'Farmer Quote',
      paddyCategory: offerCrop === 'Rice (Paddy)' ? 'Common' : 'N/A',
      minPricePerQtl: priceNum,
      maxPricePerQtl: priceNum,
      modalPricePerQtl: priceNum,
      reportingDate: new Date().toISOString().split('T')[0],
      dataSource: 'Entered by Farmer (Local Offer)',
      recordType: 'user_offer',
      estimatedDistanceKm: distNum,
    };

    onAddUserOffer(newOffer);
    setOfferBuyerName('');
    setShowOfferForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Data Label Disclosure */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Smart Mandi Price Intelligence
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Click any mandi row to inspect MSP difference &amp; load directly into Option 1, 2, or 3.
            Latest date:{' '}
            <span className="font-mono tabular-nums font-medium text-stone-900">{latestDate}</span>{' '}
            ·{' '}
            <span
              className={`font-medium ${
                sourceMode === 'verified_api' ? 'text-[#14532D]' : 'text-stone-800'
              }`}
            >
              {sourceMode === 'verified_api'
                ? 'Verified CEDA Agmarknet Feed'
                : 'CEDA API Not Connected · Demonstration Sample Mode'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefreshMarketData && (
            <button
              type="button"
              onClick={onRefreshMarketData}
              disabled={refreshingMarket}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:border-[#14532D] hover:text-[#14532D] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingMarket ? 'animate-spin' : ''}`}
              />
              Refresh Live Data
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowOfferForm((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Local Trader Offer
          </button>
        </div>
      </div>

      {/* Honest CEDA API Verification Strip */}
      <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-700 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-stone-900">Source Diagnostics:</span>{' '}
          <span>{apiDiagnostics.message}</span>
        </div>
        {apiDiagnostics.connected && (
          <span className="font-mono tabular-nums text-stone-600">
            State ID: {apiDiagnostics.resolvedBiharStateId} ·{' '}
            {apiDiagnostics.resolvedDistrictCount} districts · {apiDiagnostics.resolvedMarketCount}{' '}
            markets
            {apiDiagnostics.dateRangeUsed
              ? ` · ${apiDiagnostics.dateRangeUsed.fromDate} to ${apiDiagnostics.dateRangeUsed.toDate}`
              : ''}
          </span>
        )}
      </div>

      {/* 1-Click Segmented Crop Tabs */}
      <div
        role="tablist"
        aria-label="Filter market prices by crop"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-white p-1"
      >
        {(['All', ...SUPPORTED_CROPS] as Array<'All' | SupportedCrop>).map((crop) => {
          const active = selectedCrop === crop;
          return (
            <button
              key={crop}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCrop(crop)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#14532D] text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              {crop === 'All' ? 'All Crops' : crop}
            </button>
          );
        })}
      </div>

      {/* Add User-Entered Selling Offer Drawer */}
      {showOfferForm && (
        <form
          onSubmit={handleOfferSubmit}
          className="rounded-xl border border-amber-300 bg-amber-50/40 p-5 space-y-4"
          noValidate
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-stone-900">
              Log User-Entered Selling Offer
            </h2>
            <span className="text-xs font-medium text-amber-800">
              Labelled as: User-Entered Offer
            </span>
          </div>

          {offerError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {offerError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="uo-name" className="block text-xs font-medium text-stone-700 mb-1">
                Trader / PACS / Mill Name
              </label>
              <input
                id="uo-name"
                type="text"
                value={offerBuyerName}
                onChange={(e) => setOfferBuyerName(e.target.value)}
                placeholder="e.g. Local Trader (Village Gate)"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                required
              />
            </div>

            <div>
              <label htmlFor="uo-district" className="block text-xs font-medium text-stone-700 mb-1">
                District
              </label>
              <select
                id="uo-district"
                value={offerDistrict}
                onChange={(e) => setOfferDistrict(e.target.value as BiharDistrict)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="uo-crop" className="block text-xs font-medium text-stone-700 mb-1">
                Crop
              </label>
              <select
                id="uo-crop"
                value={offerCrop}
                onChange={(e) => setOfferCrop(e.target.value as SupportedCrop)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              >
                {SUPPORTED_CROPS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="uo-price" className="block text-xs font-medium text-stone-700 mb-1">
                Quoted Price (₹/Qtl)
              </label>
              <input
                id="uo-price"
                type="number"
                min="1"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                required
              />
            </div>

            <div>
              <label htmlFor="uo-dist" className="block text-xs font-medium text-stone-700 mb-1">
                Distance (km)
              </label>
              <input
                id="uo-dist"
                type="number"
                min="0"
                value={offerDistance}
                onChange={(e) => setOfferDistance(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              aria-label="Variety or offer note"
              value={offerVariety}
              onChange={(e) => setOfferVariety(e.target.value)}
              placeholder="Variety / note (e.g. Farm-gate cash payment)"
              className="w-full sm:w-80 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOfferForm(false)}
                className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                Save Offer to Table
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filters & Sorting Toolbar */}
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <label htmlFor="mp-search" className="sr-only">
              Search mandi, district, or variety
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              id="mp-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mandi or variety..."
              className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="mp-district" className="sr-only">
              Filter by district
            </label>
            <select
              id="mp-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
            >
              <option value="All">All Bihar Districts</option>
              {districtFilterOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mp-type" className="sr-only">
              Filter by record type
            </label>
            <select
              id="mp-type"
              value={selectedRecordType}
              onChange={(e) => setSelectedRecordType(e.target.value as RecordDataType | 'All')}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
            >
              <option value="All">All Record Types</option>
              <option value="verified_official">Verified Official Only</option>
              <option value="demonstration">Demonstration Sample Only</option>
              <option value="user_offer">User-Entered Offers Only</option>
            </select>
          </div>

          <div>
            <label htmlFor="mp-sort" className="sr-only">
              Sort market records
            </label>
            <select
              id="mp-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'modal_desc' | 'modal_asc' | 'date_desc' | 'distance_asc'
                )
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
            >
              <option value="modal_desc">Sort: Highest Modal Price</option>
              <option value="modal_asc">Sort: Lowest Modal Price</option>
              <option value="date_desc">Sort: Latest Reporting Date</option>
              <option value="distance_asc">Sort: Nearest Distance</option>
            </select>
          </div>
        </div>
      </div>

      {/* Price Comparison Chart */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-stone-900">
            Mandi Price Comparison Chart ({filteredRecords.length} records)
          </h2>
          <span className="text-xs text-stone-500">Hover any bar to inspect min/max spread</span>
        </div>
        <MandiPriceBarChart
          records={filteredRecords}
          mspBenchmark={activeMsp?.mspPerQtl}
          mspLabel={activeMsp?.category}
        />
      </div>

      {/* Mandi Comparison Data Table with Expandable Row Insights */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Mandi / Buyer</th>
                <th className="px-4 py-3 font-semibold">District</th>
                <th className="px-4 py-3 font-semibold">Commodity &amp; Variety</th>
                <th className="px-4 py-3 font-semibold text-right">Min (₹/Qtl)</th>
                <th className="px-4 py-3 font-semibold text-right">Max (₹/Qtl)</th>
                <th className="px-4 py-3 font-semibold text-right">Modal (₹/Qtl)</th>
                <th className="px-4 py-3 font-semibold">Reported</th>
                <th className="px-4 py-3 font-semibold">Source &amp; Type</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-stone-500">
                    No mandi records matched your current filters. Clear search or switch district to
                    view available Bihar markets.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const typeLabel = getRecordTypeLabel(rec.recordType);
                  const typeColor =
                    rec.recordType === 'verified_official'
                      ? 'text-[#14532D]'
                      : rec.recordType === 'user_offer'
                        ? 'text-amber-800'
                        : 'text-stone-700';
                  const isExpanded = expandedRowId === rec.id;
                  const matchingMsp = mspCatalog.find(
                    (m) =>
                      m.commodity === rec.commodity &&
                      m.mspPerQtl !== null &&
                      (rec.commodity === 'Rice (Paddy)'
                        ? rec.paddyCategory === 'Grade A'
                          ? m.category === 'Paddy (Grade A)'
                          : m.category === 'Paddy (Common)'
                        : true)
                  );
                  const mspDelta =
                    matchingMsp?.mspPerQtl !== null && matchingMsp?.mspPerQtl !== undefined
                      ? rec.modalPricePerQtl - matchingMsp.mspPerQtl
                      : null;

                  return (
                    <Fragment key={rec.id}>
                      <tr
                        onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? 'bg-emerald-50/40' : 'hover:bg-stone-50/80'
                        }`}
                      >
                        <td className="px-4 py-3 font-medium text-stone-900">
                          <div className="flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5 text-[#14532D] shrink-0" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                            )}
                            <span>{rec.mandiName}</span>
                          </div>
                          {rec.estimatedDistanceKm !== undefined && (
                            <div className="pl-5 text-[11px] font-normal text-stone-500">
                              ~{rec.estimatedDistanceKm} km est.
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-stone-700">{rec.district}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-stone-800">{rec.commodity}</div>
                          <div className="text-xs text-stone-500">{rec.variety}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-600">
                          {formatINR(rec.minPricePerQtl)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-600">
                          {formatINR(rec.maxPricePerQtl)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#14532D]">
                          {formatINR(rec.modalPricePerQtl)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-stone-600 whitespace-nowrap">
                          {rec.reportingDate}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className={`font-semibold ${typeColor}`}>{typeLabel}</div>
                          <div
                            className="text-stone-500 max-w-[180px] truncate"
                            title={rec.dataSource}
                          >
                            {rec.dataSource}
                          </div>
                        </td>
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSendToCalculator(rec, 0)}
                              className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-50 transition-colors"
                            >
                              Calculate
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            {rec.recordType === 'user_offer' && (
                              <button
                                type="button"
                                onClick={() => onRemoveUserOffer(rec.id)}
                                aria-label={`Remove ${rec.mandiName}`}
                                className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FAFAF7]">
                          <td colSpan={9} className="px-5 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                              <div className="space-y-1 max-w-xl">
                                <div className="font-semibold text-stone-900">
                                  Quick Lot Estimate ({profile.availableForSaleQtl} qtl):{' '}
                                  <span className="font-mono text-[#14532D]">
                                    {formatINR(
                                      rec.modalPricePerQtl * profile.availableForSaleQtl
                                    )}{' '}
                                    gross
                                  </span>
                                  {mspDelta !== null && (
                                    <span
                                      className={`ml-2 font-mono ${
                                        mspDelta >= 0 ? 'text-emerald-800' : 'text-red-700'
                                      }`}
                                    >
                                      · {mspDelta >= 0 ? '+' : ''}
                                      {formatINR(mspDelta)}/qtl vs. {matchingMsp?.category} MSP
                                    </span>
                                  )}
                                </div>
                                <div className="text-stone-600">
                                  {rec.notes ||
                                    `Compare this rate against nearby mandis or a local farm-gate trader after deducting transport and palledari.`}
                                </div>
                              </div>

                              <div
                                className="flex flex-wrap items-center gap-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span className="text-stone-500">Load into Calculator:</span>
                                {[0, 1, 2].map((slotIdx) => (
                                  <button
                                    key={slotIdx}
                                    type="button"
                                    onClick={() => onSendToCalculator(rec, slotIdx)}
                                    className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:border-[#14532D] hover:text-[#14532D]"
                                  >
                                    Option {slotIdx + 1}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
