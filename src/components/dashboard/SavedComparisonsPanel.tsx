import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { formatINR } from '../../services/earningsService';
import type { SavedComparison, SellingOptionInput } from '../../types/market';

interface SavedComparisonsPanelProps {
  comparisons: SavedComparison[];
  onDelete: (id: string) => void;
  onLoadIntoCalculator: (options: SellingOptionInput[]) => void;
  onGoToCalculator: () => void;
}

export function SavedComparisonsPanel({
  comparisons,
  onDelete,
  onLoadIntoCalculator,
  onGoToCalculator,
}: SavedComparisonsPanelProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            My Saved Comparisons
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Review your saved selling scenarios, reload them into the Profit Calculator, or remove
            outdated entries.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCalculator}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
        >
          New Calculation
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {comparisons.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center space-y-3">
          <Bookmark className="mx-auto h-8 w-8 text-stone-400" />
          <h2 className="font-display text-lg font-bold text-stone-900">
            No saved comparisons yet
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Compare up to three selling options in the Smart Net Earnings Engine and click Save
            Comparison to keep a record here.
          </p>
          <button
            type="button"
            onClick={onGoToCalculator}
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            Open Profit Calculator
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {comparisons.map((cmp) => (
            <div
              key={cmp.id}
              className="rounded-xl border border-stone-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-stone-900">{cmp.title}</h2>
                  <div className="text-xs text-stone-500 mt-0.5">
                    {cmp.crop} · {cmp.district} ·{' '}
                    <span className="font-mono tabular-nums">{cmp.quantityQtl} qtl</span> · Saved{' '}
                    {new Date(cmp.createdAt).toLocaleDateString('en-IN')}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onLoadIntoCalculator(
                        cmp.options.map((o) => ({
                          id: o.id,
                          label: o.label,
                          sourceType: o.sourceType,
                          mandiRecordId: o.mandiRecordId,
                          quantityQtl: o.quantityQtl,
                          sellingPricePerQtl: o.sellingPricePerQtl,
                          transportationCost: o.transportationCost,
                          loadingUnloadingCost: o.loadingUnloadingCost,
                          marketFees: o.marketFees,
                          otherExpenses: o.otherExpenses,
                        }))
                      )
                    }
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-50"
                  >
                    Load in Calculator
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(cmp.id)}
                    aria-label={`Delete ${cmp.title}`}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {cmp.options.map((opt) => {
                  const isBest = opt.label === cmp.bestOptionLabel;
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                        isBest
                          ? 'border-[#14532D]/40 bg-emerald-50/40'
                          : 'border-stone-200 bg-[#FAFAF7]'
                      }`}
                    >
                      <div className="font-semibold text-stone-900">
                        {opt.label}
                        {isBest ? (
                          <span className="ml-1.5 text-[#14532D]">· Best</span>
                        ) : null}
                      </div>
                      <div className="flex justify-between text-stone-600">
                        <span>Gross ({opt.quantityQtl} qtl × {formatINR(opt.sellingPricePerQtl)})</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(opt.grossRevenue)}
                        </span>
                      </div>
                      <div className="flex justify-between text-stone-600">
                        <span>Total Expenses</span>
                        <span className="font-mono tabular-nums">
                          − {formatINR(opt.totalExpenses)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-stone-200 pt-1.5 font-bold text-stone-900">
                        <span>Net Earnings</span>
                        <span className="font-mono tabular-nums text-[#14532D]">
                          {formatINR(opt.netEarnings)} ({formatINR(opt.netRealizationPerQtl)}/qtl)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
