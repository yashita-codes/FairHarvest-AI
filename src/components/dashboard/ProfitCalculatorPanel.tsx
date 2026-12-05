import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
} from 'lucide-react';
import { compareSellingOptions, formatINR } from '../../services/earningsService';
import type {
  FarmerProfile,
  MandiPriceRecord,
  SavedComparison,
  SellingOptionInput,
} from '../../types/market';
import { ExpenseBreakdownChart } from '../MandiCharts';

interface ProfitCalculatorPanelProps {
  profile: FarmerProfile;
  records: MandiPriceRecord[];
  userOffers: MandiPriceRecord[];
  options: SellingOptionInput[];
  onChangeOptions: (next: SellingOptionInput[]) => void;
  onSaveComparison: (comparison: SavedComparison) => void;
  onAskAdvisor: () => void;
}

export function ProfitCalculatorPanel({
  profile,
  records,
  userOffers,
  options,
  onChangeOptions,
  onSaveComparison,
  onAskAdvisor,
}: ProfitCalculatorPanelProps) {
  const [saveTitle, setSaveTitle] = useState(
    `${profile.crop} · ${profile.district} (${profile.availableForSaleQtl} qtl)`
  );
  const [isCustomTitle, setIsCustomTitle] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [masterQty, setMasterQty] = useState<number>(
    options[0]?.quantityQtl || profile.availableForSaleQtl
  );
  const [expandedMath, setExpandedMath] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const nextQty = options[0]?.quantityQtl || profile.availableForSaleQtl;
    setMasterQty(nextQty);
  }, [options, profile.availableForSaleQtl]);

  useEffect(() => {
    if (!isCustomTitle) {
      setSaveTitle(
        `${profile.crop} · ${profile.district} (${options[0]?.quantityQtl || profile.availableForSaleQtl} qtl)`
      );
    }
  }, [isCustomTitle, profile.crop, profile.district, profile.availableForSaleQtl, options]);

  const summary = compareSellingOptions(options);
  const allChoices = [...userOffers, ...records].filter(
    (r) => r.commodity === profile.crop
  );

  const applyMasterQuantity = (qty: number) => {
    const safeQty = Math.max(1, Math.min(500, qty));
    setMasterQty(safeQty);
    onChangeOptions(
      options.map((opt) => ({
        ...opt,
        quantityQtl: safeQty,
      }))
    );
  };

  const updateField = (
    idx: number,
    field: keyof SellingOptionInput,
    value: string | number
  ) => {
    const next = options.map((opt, i) => (i === idx ? { ...opt, [field]: value } : opt));
    onChangeOptions(next);
  };

  const applyExpensePreset = (
    idx: number,
    preset: 'farm_gate' | 'nearby_20km' | 'distant_45km'
  ) => {
    const opt = options[idx];
    const qty = Math.max(1, opt.quantityQtl || masterQty);
    const rate = Math.max(1, opt.sellingPricePerQtl || 2200);

    let transport = 0;
    let loading = 0;
    let fees = 0;
    let other = 0;

    if (preset === 'nearby_20km') {
      transport = 1400;
      loading = Math.round(qty * 20);
      fees = Math.round(qty * rate * 0.008);
      other = 150;
    } else if (preset === 'distant_45km') {
      transport = 5200;
      loading = Math.round(qty * 35);
      fees = Math.round(qty * rate * 0.015);
      other = 400;
    }

    const next = options.map((o, i) =>
      i === idx
        ? {
            ...o,
            transportationCost: transport,
            loadingUnloadingCost: loading,
            marketFees: fees,
            otherExpenses: other,
          }
        : o
    );
    onChangeOptions(next);
  };

  const applyMandiPrefill = (idx: number, recordId: string) => {
    const rec = [...userOffers, ...records].find((r) => r.id === recordId);
    if (!rec) return;

    const qty = options[idx].quantityQtl || masterQty;
    const dist = rec.estimatedDistanceKm ?? 20;
    const estTransport = rec.recordType === 'user_offer' && dist === 0 ? 0 : Math.round(dist * 75);
    const estLoading = rec.recordType === 'user_offer' && dist === 0 ? 0 : Math.round(qty * 25);
    const estFees =
      rec.recordType === 'user_offer' && dist === 0
        ? 0
        : Math.round(qty * rec.modalPricePerQtl * 0.01);

    const next = options.map((opt, i) =>
      i === idx
        ? {
            ...opt,
            label: `${rec.mandiName} (${rec.district})`,
            sourceType:
              rec.recordType === 'user_offer'
                ? ('local_trader' as const)
                : ('mandi_reference' as const),
            mandiRecordId: rec.id,
            quantityQtl: qty,
            sellingPricePerQtl: rec.modalPricePerQtl,
            transportationCost: estTransport,
            loadingUnloadingCost: estLoading,
            marketFees: estFees,
            otherExpenses: 0,
          }
        : opt
    );
    onChangeOptions(next);
  };

  const handleResetDefaults = () => {
    const qty = profile.availableForSaleQtl;
    setMasterQty(qty);
    onChangeOptions([
      {
        id: 'opt-1',
        label: 'Option A: Nearby Mandi',
        sourceType: 'mandi_reference',
        quantityQtl: qty,
        sellingPricePerQtl: 2290,
        transportationCost: 1400,
        loadingUnloadingCost: 700,
        marketFees: 650,
        otherExpenses: 150,
      },
      {
        id: 'opt-2',
        label: 'Option B: Distant Higher-Rate Mandi',
        sourceType: 'mandi_reference',
        quantityQtl: qty,
        sellingPricePerQtl: 2485,
        transportationCost: 5200,
        loadingUnloadingCost: 1200,
        marketFees: 1600,
        otherExpenses: 500,
      },
      {
        id: 'opt-3',
        label: 'Option C: Local Farm-Gate Trader',
        sourceType: 'local_trader',
        quantityQtl: qty,
        sellingPricePerQtl: 2210,
        transportationCost: 0,
        loadingUnloadingCost: 0,
        marketFees: 0,
        otherExpenses: 0,
      },
    ]);
  };

  const handleSave = () => {
    const validOpts = summary.options.filter((o) => o.isValid);
    if (validOpts.length === 0 || !summary.bestOptionId) return;
    const best = validOpts.find((o) => o.id === summary.bestOptionId) || validOpts[0];

    const record: SavedComparison = {
      id: `cmp-${Date.now()}`,
      title:
        saveTitle.trim() ||
        `${profile.crop} Comparison (${new Date().toLocaleDateString('en-IN')})`,
      createdAt: new Date().toISOString(),
      crop: profile.crop,
      district: profile.district,
      quantityQtl: best.quantityQtl,
      bestOptionLabel: best.label,
      bestNetEarnings: best.netEarnings,
      bestNetPerQtl: best.netRealizationPerQtl,
      options: summary.options,
    };
    onSaveComparison(record);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const bestOption = summary.options.find((o) => o.id === summary.bestOptionId);
  const validOptionsSorted = summary.options
    .filter((o) => o.isValid)
    .sort((a, b) => b.netEarnings - a.netEarnings);
  const highestPriceOption = [...validOptionsSorted].sort(
    (a, b) => b.sellingPricePerQtl - a.sellingPricePerQtl
  )[0];

  // Deterministic break-even insight when highest quoted price isn't the highest net earner
  const showGrossVsNetInsight =
    bestOption &&
    highestPriceOption &&
    bestOption.id !== highestPriceOption.id &&
    highestPriceOption.grossRevenue > bestOption.grossRevenue;

  const grossAdvantage =
    bestOption && highestPriceOption
      ? highestPriceOption.grossRevenue - bestOption.grossRevenue
      : 0;
  const extraExpense =
    bestOption && highestPriceOption
      ? highestPriceOption.totalExpenses - bestOption.totalExpenses
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Smart Net Earnings Engine
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Compare up to 3 selling options interactively. Adjust harvest quantity or use 1-click
            Bihar transport presets below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Example
        </button>
      </div>

      {/* Master Interactive Quantity Slider */}
      <div className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[240px] space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="calc-master-qty" className="font-semibold text-stone-800">
              Lot Size Across All 3 Options (Slide to test scale)
            </label>
            <span className="font-mono tabular-nums font-bold text-[#14532D]">
              {masterQty} quintals
            </span>
          </div>
          <input
            id="calc-master-qty"
            type="range"
            min={5}
            max={150}
            step={5}
            value={masterQty}
            onChange={(e) => applyMasterQuantity(Number(e.target.value))}
            className="w-full accent-[#14532D] cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-stone-500 mr-1">Quick Lot:</span>
          {[15, 25, 35, 50, 75].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => applyMasterQuantity(q)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-mono font-medium transition-colors ${
                masterQty === q
                  ? 'bg-[#14532D] text-white'
                  : 'border border-stone-200 bg-[#FAFAF7] text-stone-700 hover:bg-stone-100'
              }`}
            >
              {q} qtl
            </button>
          ))}
        </div>
      </div>

      {/* Winner Summary Banner */}
      {bestOption && (
        <div className="rounded-xl border border-emerald-800/25 bg-[#14532D] p-5 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-amber-300">
              Highest Estimated Net Return
            </div>
            <div className="font-display text-xl font-bold">{bestOption.label}</div>
            <div className="text-xs text-emerald-100">
              {summary.spreadBetweenBestAndSecond > 0
                ? `Earns ${formatINR(summary.spreadBetweenBestAndSecond)} more net than the next-best option`
                : 'Currently tied for highest net earnings'}
              {summary.spreadBetweenBestAndWorst > summary.spreadBetweenBestAndSecond
                ? ` (${formatINR(summary.spreadBetweenBestAndWorst)} above lowest option).`
                : '.'}
            </div>
          </div>

          <div className="flex items-center gap-6 font-mono tabular-nums">
            <div>
              <div className="text-[11px] text-emerald-200">Net Earnings</div>
              <div className="text-2xl font-bold text-white">
                {formatINR(bestOption.netEarnings)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-emerald-200">Net Realization</div>
              <div className="text-xl font-bold text-amber-300">
                {formatINR(bestOption.netRealizationPerQtl, true)}/qtl
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Break-Even Price-vs-Expense Insight */}
      {showGrossVsNetInsight && bestOption && highestPriceOption && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs text-stone-800">
          <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-stone-900">Why the highest quoted rate lost:</span>{' '}
            {highestPriceOption.label} quotes{' '}
            <span className="font-mono font-semibold">
              +{formatINR(grossAdvantage)}
            </span>{' '}
            more in gross revenue, but adds{' '}
            <span className="font-mono font-semibold">
              +{formatINR(extraExpense)}
            </span>{' '}
            in extra transport and mandi expenses—leaving you{' '}
            <span className="font-mono font-bold text-red-700">
              {formatINR(bestOption.netEarnings - highestPriceOption.netEarnings)}
            </span>{' '}
            behind {bestOption.label}.
          </div>
        </div>
      )}

      {/* 3-Option Calculator Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {options.map((opt, idx) => {
          const calc = summary.options[idx];
          const isBest = calc.id === summary.bestOptionId && calc.isValid;
          const isMathOpen = !!expandedMath[opt.id];

          return (
            <div
              key={opt.id}
              className={`rounded-xl border bg-white p-5 space-y-4 transition-colors ${
                isBest ? 'border-[#14532D] ring-1 ring-[#14532D]/20' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <span className="text-xs font-semibold text-stone-500">
                  Selling Option {idx + 1}
                </span>
                {isBest ? (
                  <span className="text-xs font-bold text-[#14532D]">Best Net Option</span>
                ) : null}
              </div>

              {/* Quick Mandi Prefill */}
              <div>
                <label
                  htmlFor={`prefill-${opt.id}`}
                  className="block text-[11px] font-medium text-stone-500 mb-1"
                >
                  Prefill from {profile.crop} market record
                </label>
                <select
                  id={`prefill-${opt.id}`}
                  value={opt.mandiRecordId || ''}
                  onChange={(e) => applyMandiPrefill(idx, e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAFAF7] px-2.5 py-1.5 text-xs text-stone-800"
                >
                  <option value="">Select mandi or offer to prefill...</option>
                  {allChoices.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.mandiName} ({rec.district}) — {formatINR(rec.modalPricePerQtl)}/qtl
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`label-${opt.id}`}
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Option Name
                </label>
                <input
                  id={`label-${opt.id}`}
                  type="text"
                  value={opt.label}
                  onChange={(e) => updateField(idx, 'label', e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`qty-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Quantity (Qtl)
                  </label>
                  <input
                    id={`qty-${opt.id}`}
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={opt.quantityQtl}
                    onChange={(e) => updateField(idx, 'quantityQtl', Number(e.target.value))}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`price-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Price (₹/Qtl)
                  </label>
                  <input
                    id={`price-${opt.id}`}
                    type="number"
                    min="1"
                    value={opt.sellingPricePerQtl}
                    onChange={(e) =>
                      updateField(idx, 'sellingPricePerQtl', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
              </div>

              {/* 1-Click Bihar Cost Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-stone-500">
                  Quick Expense Presets:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyExpensePreset(idx, 'farm_gate')}
                    className="rounded border border-stone-200 bg-[#FAFAF7] px-2 py-1 text-[11px] font-medium text-stone-700 hover:border-[#14532D]"
                  >
                    Farm Gate (₹0)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyExpensePreset(idx, 'nearby_20km')}
                    className="rounded border border-stone-200 bg-[#FAFAF7] px-2 py-1 text-[11px] font-medium text-stone-700 hover:border-[#14532D]"
                  >
                    ~20 km Mandi
                  </button>
                  <button
                    type="button"
                    onClick={() => applyExpensePreset(idx, 'distant_45km')}
                    className="rounded border border-stone-200 bg-[#FAFAF7] px-2 py-1 text-[11px] font-medium text-stone-700 hover:border-[#14532D]"
                  >
                    ~45 km Mandi
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`trans-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Transport Cost (₹)
                  </label>
                  <input
                    id={`trans-${opt.id}`}
                    type="number"
                    min="0"
                    value={opt.transportationCost}
                    onChange={(e) =>
                      updateField(idx, 'transportationCost', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`load-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Loading/Unload (₹)
                  </label>
                  <input
                    id={`load-${opt.id}`}
                    type="number"
                    min="0"
                    value={opt.loadingUnloadingCost}
                    onChange={(e) =>
                      updateField(idx, 'loadingUnloadingCost', Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`fees-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Market Fees (₹)
                  </label>
                  <input
                    id={`fees-${opt.id}`}
                    type="number"
                    min="0"
                    value={opt.marketFees}
                    onChange={(e) => updateField(idx, 'marketFees', Number(e.target.value))}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`other-${opt.id}`}
                    className="block text-xs font-medium text-stone-700 mb-1"
                  >
                    Other Expenses (₹)
                  </label>
                  <input
                    id={`other-${opt.id}`}
                    type="number"
                    min="0"
                    value={opt.otherExpenses}
                    onChange={(e) => updateField(idx, 'otherExpenses', Number(e.target.value))}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  />
                </div>
              </div>

              {calc.validationErrors.length > 0 ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
                  {calc.validationErrors.map((err) => (
                    <div key={err}>{err}</div>
                  ))}
                </div>
              ) : (
                <div className="border-t border-stone-200 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Gross Revenue</span>
                    <span className="font-mono tabular-nums font-medium text-stone-900">
                      {formatINR(calc.grossRevenue)}
                    </span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Total Expenses ({calc.expenseSharePercent}%)</span>
                    <span className="font-mono tabular-nums font-medium text-amber-800">
                      − {formatINR(calc.totalExpenses)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-stone-100 pt-2 text-sm font-bold">
                    <span className="text-stone-900">Net Earnings</span>
                    <span className="font-mono tabular-nums text-[#14532D]">
                      {formatINR(calc.netEarnings)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-stone-600">Net Realization / Quintal</span>
                    <span className="font-mono tabular-nums font-semibold text-stone-900">
                      {formatINR(calc.netRealizationPerQtl, true)}/qtl
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMath((prev) => ({ ...prev, [opt.id]: !prev[opt.id] }))
                    }
                    className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-[#14532D] hover:underline"
                  >
                    {isMathOpen ? (
                      <>
                        Hide step-by-step math <ChevronUp className="h-3 w-3" />
                      </>
                    ) : (
                      <>
                        Show step-by-step math <ChevronDown className="h-3 w-3" />
                      </>
                    )}
                  </button>

                  {isMathOpen && (
                    <div className="rounded-lg bg-[#FAFAF7] border border-stone-200 p-2.5 text-[11px] font-mono tabular-nums text-stone-700 space-y-1">
                      <div>
                        Gross: {opt.quantityQtl} qtl × {formatINR(opt.sellingPricePerQtl)} ={' '}
                        {formatINR(calc.grossRevenue)}
                      </div>
                      <div>
                        Expenses: {formatINR(opt.transportationCost)} +{' '}
                        {formatINR(opt.loadingUnloadingCost)} + {formatINR(opt.marketFees)} +{' '}
                        {formatINR(opt.otherExpenses)} = {formatINR(calc.totalExpenses)}
                      </div>
                      <div>
                        Net: {formatINR(calc.grossRevenue)} − {formatINR(calc.totalExpenses)} ={' '}
                        {formatINR(calc.netEarnings)}
                      </div>
                      <div>
                        Per Qtl: {formatINR(calc.netEarnings)} ÷ {opt.quantityQtl} ={' '}
                        {formatINR(calc.netRealizationPerQtl, true)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Expense Breakdown Visualization & Save Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-stone-900">
            Detailed Expense &amp; Net Realization Breakdown
          </h2>
          <ExpenseBreakdownChart options={summary.options} bestOptionId={summary.bestOptionId} />

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Option</th>
                  <th className="py-2 px-3 font-medium text-right">Transport</th>
                  <th className="py-2 px-3 font-medium text-right">Loading</th>
                  <th className="py-2 px-3 font-medium text-right">Fees + Other</th>
                  <th className="py-2 pl-3 font-medium text-right">Diff vs Best</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-mono tabular-nums">
                {summary.options.map((opt) => {
                  const diff = bestOption ? opt.netEarnings - bestOption.netEarnings : 0;
                  return (
                    <tr key={opt.id}>
                      <td className="py-2 pr-3 font-sans font-medium text-stone-900">
                        {opt.label}
                      </td>
                      <td className="py-2 px-3 text-right text-stone-700">
                        {formatINR(opt.transportationCost)}
                      </td>
                      <td className="py-2 px-3 text-right text-stone-700">
                        {formatINR(opt.loadingUnloadingCost)}
                      </td>
                      <td className="py-2 px-3 text-right text-stone-700">
                        {formatINR(opt.marketFees + opt.otherExpenses)}
                      </td>
                      <td
                        className={`py-2 pl-3 text-right font-semibold ${
                          diff === 0 ? 'text-[#14532D]' : 'text-red-700'
                        }`}
                      >
                        {diff === 0 ? 'Best' : formatINR(diff)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h2 className="font-display text-base font-bold text-stone-900">
              Save or Explain This Comparison
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              Save this calculation to review later or ask FairHarvest Advisor to explain why one
              option outperforms another.
            </p>
            <div>
              <label htmlFor="save-title" className="block text-xs font-medium text-stone-700 mb-1">
                Comparison Title
              </label>
              <input
                id="save-title"
                type="text"
                value={saveTitle}
                onChange={(e) => {
                  setIsCustomTitle(true);
                  setSaveTitle(e.target.value);
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {savedSuccess && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Saved to My Saved Comparisons.
              </div>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={!bestOption}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save Comparison
            </button>
            <button
              type="button"
              onClick={onAskAdvisor}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              Explain Results with FairHarvest Advisor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
