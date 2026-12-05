import { useEffect, useState } from 'react';
import type {
  HistoricalTrendPoint,
  MandiPriceRecord,
  SellingOptionCalculated,
} from '../types/market';
import { formatINR } from '../services/earningsService';

interface MandiPriceBarChartProps {
  records: MandiPriceRecord[];
  mspBenchmark?: number | null;
  mspLabel?: string;
}

export function MandiPriceBarChart({
  records,
  mspBenchmark,
  mspLabel,
}: MandiPriceBarChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const topRecords = records.slice(0, 8);

  if (topRecords.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 text-center text-sm text-stone-600">
        No mandi records match your active filter to chart.
      </div>
    );
  }

  const allValues = topRecords.flatMap((r) => [r.minPricePerQtl, r.maxPricePerQtl, r.modalPricePerQtl]);
  if (mspBenchmark) allValues.push(mspBenchmark);

  const minVal = Math.max(0, Math.floor((Math.min(...allValues) - 150) / 100) * 100);
  const maxVal = Math.ceil((Math.max(...allValues) + 150) / 100) * 100;
  const span = Math.max(100, maxVal - minVal);

  const toPercent = (val: number) => Math.max(2, Math.min(98, ((val - minVal) / span) * 100));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
        <span>Modal price bar (₹/quintal) with min–max trading range</span>
        {mspBenchmark ? (
          <span className="font-mono tabular-nums font-medium text-amber-800">
            MSP Reference: {formatINR(mspBenchmark)}/qtl ({mspLabel})
          </span>
        ) : null}
      </div>

      <div className="space-y-3">
        {topRecords.map((rec) => {
          const modalPct = toPercent(rec.modalPricePerQtl);
          const minPct = toPercent(rec.minPricePerQtl);
          const maxPct = toPercent(rec.maxPricePerQtl);
          const mspPct = mspBenchmark ? toPercent(mspBenchmark) : null;
          const isHovered = hoveredId === rec.id;

          const barColor =
            rec.recordType === 'user_offer'
              ? 'bg-amber-600'
              : rec.recordType === 'verified_official'
                ? 'bg-[#14532D]'
                : 'bg-[#15803D]';

          return (
            <div
              key={rec.id}
              onMouseEnter={() => setHoveredId(rec.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="group space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <div className="min-w-0 truncate font-medium text-stone-800">
                  {rec.mandiName}{' '}
                  <span className="text-stone-500 font-normal">
                    · {rec.district} · {rec.variety}
                  </span>
                </div>
                <div className="shrink-0 font-mono tabular-nums font-semibold text-stone-900">
                  {formatINR(rec.modalPricePerQtl)}/qtl
                </div>
              </div>

              <div className="relative h-6 w-full rounded-md bg-stone-100 border border-stone-200 overflow-hidden">
                {/* Modal bar */}
                <div
                  className={`h-full ${barColor} transition-opacity ${isHovered ? 'opacity-95' : 'opacity-85'}`}
                  style={{ width: `${modalPct}%` }}
                />

                {/* Min-max range whisker */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-1 bg-stone-900/40 rounded-full pointer-events-none"
                  style={{
                    left: `${minPct}%`,
                    width: `${Math.max(1.5, maxPct - minPct)}%`,
                  }}
                />

                {/* MSP vertical reference marker */}
                {mspPct !== null && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-600 pointer-events-none"
                    style={{ left: `${mspPct}%` }}
                    title={`MSP Benchmark: ${formatINR(mspBenchmark || 0)}/qtl`}
                  />
                )}
              </div>

              {isHovered && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-stone-600">
                  <span>Min: {formatINR(rec.minPricePerQtl)}</span>
                  <span>·</span>
                  <span>Modal: {formatINR(rec.modalPricePerQtl)}</span>
                  <span>·</span>
                  <span>Max: {formatINR(rec.maxPricePerQtl)}</span>
                  <span>·</span>
                  <span>Date: {rec.reportingDate}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-stone-100 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#15803D]" />
          Demonstration Mandi Record
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-600" />
          User-Entered Offer / MSP Marker
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#14532D]" />
          Verified Official API Record
        </span>
      </div>
    </div>
  );
}

interface HistoricalTrendChartProps {
  points: HistoricalTrendPoint[];
  cropName: string;
  mspBenchmark?: number | null;
}

export function HistoricalTrendChart({
  points,
  cropName,
  mspBenchmark,
}: HistoricalTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, points.length - 1));

  useEffect(() => {
    setActiveIndex(Math.max(0, points.length - 1));
  }, [points]);

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 text-center text-sm text-stone-600">
        Historical series unavailable for {cropName}.
      </div>
    );
  }

  const width = 680;
  const height = 240;
  const padL = 56;
  const padR = 24;
  const padT = 22;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const prices = points.flatMap((p) => [p.minPricePerQtl, p.maxPricePerQtl, p.modalPricePerQtl]);
  if (mspBenchmark) prices.push(mspBenchmark);

  const minY = Math.floor((Math.min(...prices) - 100) / 50) * 50;
  const maxY = Math.ceil((Math.max(...prices) + 100) / 50) * 50;
  const ySpan = Math.max(100, maxY - minY);

  const getX = (idx: number) =>
    points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - ((val - minY) / ySpan) * plotH;

  const modalPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.modalPricePerQtl).toFixed(1)}`)
    .join(' ');

  const bandPath = [
    ...points.map(
      (p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.maxPricePerQtl).toFixed(1)}`
    ),
    ...[...points]
      .reverse()
      .map((p, i) => {
        const origIdx = points.length - 1 - i;
        return `L ${getX(origIdx).toFixed(1)} ${getY(p.minPricePerQtl).toFixed(1)}`;
      }),
    'Z',
  ].join(' ');

  const yTicks = [minY, Math.round(minY + ySpan / 2), maxY];
  const activePoint = points[Math.min(activeIndex, points.length - 1)];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-50 border border-stone-200 px-3.5 py-2.5 text-xs">
        <div className="font-medium text-stone-800">
          {activePoint.date} · {activePoint.mandiName} ({activePoint.district})
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span className="text-stone-600">Min: {formatINR(activePoint.minPricePerQtl)}</span>
          <span className="font-semibold text-[#14532D]">
            Modal: {formatINR(activePoint.modalPricePerQtl)}/qtl
          </span>
          <span className="text-stone-600">Max: {formatINR(activePoint.maxPricePerQtl)}</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label={`Historical modal price trend for ${cropName} in Bihar`}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E7E5E4"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-stone-500 text-[11px]"
                  style={{ fontFamily: 'JetBrains Mono, monospace' }}
                >
                  ₹{tick}
                </text>
              </g>
            );
          })}

          {/* MSP dashed reference line */}
          {mspBenchmark && (
            <g>
              <line
                x1={padL}
                y1={getY(mspBenchmark)}
                x2={width - padR}
                y2={getY(mspBenchmark)}
                stroke="#D97706"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={width - padR}
                y={getY(mspBenchmark) - 6}
                textAnchor="end"
                className="fill-amber-700 text-[10px] font-medium"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                MSP ₹{mspBenchmark}
              </text>
            </g>
          )}

          {/* Min-Max shaded range */}
          <path d={bandPath} fill="#15803D" fillOpacity="0.1" />

          {/* Modal trend line */}
          <path
            d={modalPath}
            fill="none"
            stroke="#14532D"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive points & date labels */}
          {points.map((pt, i) => {
            const cx = getX(i);
            const cy = getY(pt.modalPricePerQtl);
            const isSelected = i === activeIndex;
            return (
              <g key={pt.date}>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-stone-600 text-[11px]"
                >
                  {pt.label}
                </text>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : 4}
                  fill={isSelected ? '#D97706' : '#14532D'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => setActiveIndex(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface ExpenseBreakdownChartProps {
  options: SellingOptionCalculated[];
  bestOptionId: string | null;
}

export function ExpenseBreakdownChart({
  options,
  bestOptionId,
}: ExpenseBreakdownChartProps) {
  const valid = options.filter((o) => o.isValid && o.grossRevenue > 0);
  if (valid.length === 0) return null;

  const maxGross = Math.max(...valid.map((o) => o.grossRevenue), 1);

  return (
    <div className="space-y-4">
      {valid.map((opt) => {
        const netPct = Math.max(0, (opt.netEarnings / maxGross) * 100);
        const transportPct = (opt.transportationCost / maxGross) * 100;
        const otherExpPct =
          ((opt.loadingUnloadingCost + opt.marketFees + opt.otherExpenses) / maxGross) * 100;
        const isBest = opt.id === bestOptionId;

        return (
          <div key={opt.id} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-stone-900">
                {opt.label}
                {isBest ? (
                  <span className="ml-2 text-emerald-800 font-medium">· Highest Net Return</span>
                ) : null}
              </span>
              <span className="font-mono tabular-nums text-stone-700">
                Net {formatINR(opt.netEarnings)} / Gross {formatINR(opt.grossRevenue)}
              </span>
            </div>
            <div className="flex h-5 w-full overflow-hidden rounded-md bg-stone-100 border border-stone-200">
              <div
                className="bg-[#14532D] h-full"
                style={{ width: `${netPct}%` }}
                title={`Net Earnings: ${formatINR(opt.netEarnings)}`}
              />
              <div
                className="bg-amber-500 h-full"
                style={{ width: `${transportPct}%` }}
                title={`Transport: ${formatINR(opt.transportationCost)}`}
              />
              <div
                className="bg-stone-400 h-full"
                style={{ width: `${otherExpPct}%` }}
                title={`Loading, Fees & Other: ${formatINR(
                  opt.loadingUnloadingCost + opt.marketFees + opt.otherExpenses
                )}`}
              />
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-stone-100 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#14532D]" />
          Net Farmer Earnings
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />
          Transportation Cost
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-stone-400" />
          Loading, Market Fees &amp; Other
        </span>
      </div>
    </div>
  );
}
