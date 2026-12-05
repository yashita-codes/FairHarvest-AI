import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Scale,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  DEMONSTRATION_MANDI_RECORDS,
  OFFICIAL_MSP_CATALOG,
  SUPPORTED_CROPS,
} from '../data/biharMarketData';
import { compareSellingOptions, formatINR } from '../services/earningsService';
import type { MandiPriceRecord, SupportedCrop } from '../types/market';
import { PublicHeader } from './PublicHeader';
import { FairHarvestLogo } from './FairHarvestLogo';

interface LandingPageProps {
  onNavigate: (path: string) => void;
  onLaunchWithSample?: (crop: SupportedCrop, quantityQtl: number, record?: MandiPriceRecord) => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is the difference between modal price and maximum price at a mandi?',
    answer:
      'Maximum price reflects only the top-quality dry lots sold on that day. Modal price is the rate at which the highest volume of standard Fair Average Quality (FAQ) produce traded—making it a far more reliable benchmark for planning your expected return.',
  },
  {
    question: 'Why can a distant mandi with a higher price give me lower net earnings?',
    answer:
      'Higher quoted prices often come with ₹2,500–₹4,500+ in extra tractor or pickup transport, loading/unloading charges, and market fees. FairHarvest AI deducts all expenses from gross revenue so you see Net Realization per Quintal in rupees.',
  },
  {
    question: 'Does official MSP guarantee that every private mandi will pay that price?',
    answer:
      'No. Minimum Support Price (MSP) is the government procurement benchmark for eligible FAQ grain delivered to authorized agencies or PACS during the procurement window. Private traders can buy above or below MSP depending on grain moisture and local arrivals.',
  },
  {
    question: 'How does FairHarvest AI separate verified data from demonstration data?',
    answer:
      'Every record displays its source and reporting type clearly. Official Government of India MSP benchmarks (e.g., KMS 2026–27 Paddy Common at ₹2,441/qtl) are marked as Verified Official Reference, while sample mandi tables are explicitly labelled Demonstration Sample whenever a live Agmarknet API feed is not connected.',
  },
  {
    question: 'How are my net earnings calculated—does AI estimate the math?',
    answer:
      'No. All financial calculations (Gross Revenue, Total Expenses, Net Earnings, and Net Realization per Quintal) use deterministic JavaScript/TypeScript arithmetic. The AI assistant only explains those exact computed numbers in plain language.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01.',
    title: 'Enter your harvested rice quantity',
    body: 'Select your district in Bihar, crop (Rice, Wheat, Maize, or Potato), quality grade, and quintals ready to sell.',
    actionLabel: 'Set Your Harvest Profile',
    targetPath: '/dashboard',
    example: 'Example: Patna District · Rice (Paddy) · 35 quintals ready for sale · Common Grade.',
  },
  {
    step: '02.',
    title: 'Explore available market prices',
    body: 'Filter mandi modal, minimum, and maximum rates across nearby districts with clear sample vs. official data labels.',
    actionLabel: 'Browse Mandi Prices',
    targetPath: '/dashboard/prices',
    example: 'Compare Fatuha (₹2,290/qtl) vs. Bihta (₹2,485/qtl) vs. your local trader quote.',
  },
  {
    step: '03.',
    title: 'Compare transport & selling expenses',
    body: 'Enter tractor freight, loading/unloading charges, market fees, and any local trader quote side by side.',
    actionLabel: 'Open Profit Calculator',
    targetPath: '/dashboard/calculator',
    example: 'Subtract tractor hire (₹1,400–₹5,400), palledari, and market charges automatically.',
  },
  {
    step: '04.',
    title: 'Discover the best net return',
    body: 'See exact Net Earnings and Net Realization per Quintal, verify against MSP, and save your comparison.',
    actionLabel: 'Check MSP & Advisor',
    targetPath: '/dashboard/insights',
    example: 'Verify against KMS 2026–27 MSP (₹2,441/qtl Common) or ask FairHarvest Advisor.',
  },
];

export function LandingPage({ onNavigate, onLaunchWithSample }: LandingPageProps) {
  useDocumentMeta({
    title: 'FairHarvest AI – Bihar Rice Mandi Prices & Profit Calculator',
    description:
      'Compare rice mandi prices in Bihar, calculate net earnings after transport and fees, and check paddy MSP benchmarks with FairHarvest AI.',
    robots: 'index, follow',
    canonicalPath: '/',
  });

  const [previewCrop, setPreviewCrop] = useState<SupportedCrop>('Rice (Paddy)');
  const [simQty, setSimQty] = useState<number>(35);
  const [simDistantTransport, setSimDistantTransport] = useState<number>(5400);
  const [activeHowStep, setActiveHowStep] = useState<number>(0);

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactDistrict, setContactDistrict] = useState('Patna');
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactError, setContactError] = useState('');

  const paddyCommonMsp = OFFICIAL_MSP_CATALOG.find(
    (m) => m.commodity === 'Rice (Paddy)' && m.category === 'Paddy (Common)'
  );
  const paddyGradeAMsp = OFFICIAL_MSP_CATALOG.find(
    (m) => m.commodity === 'Rice (Paddy)' && m.category === 'Paddy (Grade A)'
  );

  const sampleCropRows = DEMONSTRATION_MANDI_RECORDS.filter(
    (r) => r.commodity === previewCrop
  ).slice(0, 4);

  const nearbyOption = sampleCropRows[0] || DEMONSTRATION_MANDI_RECORDS[0];
  const distantOption =
    [...sampleCropRows].sort((a, b) => b.modalPricePerQtl - a.modalPricePerQtl)[0] ||
    DEMONSTRATION_MANDI_RECORDS[1];

  const quickSimSummary = compareSellingOptions([
    {
      id: 'sim-nearby',
      label: `${nearbyOption.mandiName} (Nearby)`,
      sourceType: 'mandi_reference',
      quantityQtl: simQty,
      sellingPricePerQtl: nearbyOption.modalPricePerQtl,
      transportationCost: 1400,
      loadingUnloadingCost: Math.round(simQty * 20),
      marketFees: Math.round(simQty * nearbyOption.modalPricePerQtl * 0.008),
      otherExpenses: 0,
    },
    {
      id: 'sim-distant',
      label: `${distantOption.mandiName} (Higher Rate)`,
      sourceType: 'mandi_reference',
      quantityQtl: simQty,
      sellingPricePerQtl: distantOption.modalPricePerQtl,
      transportationCost: simDistantTransport,
      loadingUnloadingCost: Math.round(simQty * 35),
      marketFees: Math.round(simQty * distantOption.modalPricePerQtl * 0.015),
      otherExpenses: 350,
    },
  ]);

  const simNear = quickSimSummary.options[0];
  const simFar = quickSimSummary.options[1];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactEmail.trim() || !contactEmail.includes('@')) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactError('Please describe your question in at least 10 characters.');
      return;
    }
    setContactSubmitted(true);
    setContactEmail('');
    setContactMessage('');
  };

  const launchCalculator = (record?: MandiPriceRecord) => {
    if (onLaunchWithSample) {
      onLaunchWithSample(previewCrop, simQty, record);
    } else {
      onNavigate('/dashboard/calculator');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#1C1917]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <PublicHeader currentPath="/" onNavigate={onNavigate} />

      <main>
        {/* HERO SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#15803D] mb-4">
                <span>Bihar Agricultural Intelligence</span>
                <span aria-hidden="true">·</span>
                <span>Rice (Paddy), Wheat, Maize &amp; Potato</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-stone-900 leading-[1.08] text-balance">
                Every Harvest Deserves a Fair Price.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
                Make smarter rice-selling decisions with real market insights, transparent price
                comparisons and AI-powered earning calculations.
              </p>

              <p className="mt-3 text-sm font-medium text-[#14532D]">
                Know your market. Compare your options. Harvest a fairer return.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/prices')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 focus-visible:ring-offset-2"
                >
                  Compare Market Prices
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#quick-try"
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Try Live Profit Preview
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] overflow-hidden rounded-2xl border border-stone-200 bg-emerald-950">
                <img
                  src="/src/assets/images/hero_bihar_harvest_1796452804347.jpg"
                  alt="Rice farmer in Bihar standing beside harvested paddy grain sacks while reviewing market intelligence on a tablet"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 text-white">
                  <div className="text-xs font-medium text-amber-300">
                    Built for Small &amp; Marginal Farmers in Bihar
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-white/95">
                    Compare mandi modal rates, transport deductions, and verified MSP in rupees per
                    quintal.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Benchmark Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 border-y border-stone-200 bg-white rounded-xl p-5">
            <div className="space-y-1">
              <div className="text-xs text-stone-500">Verified Paddy MSP (Common)</div>
              <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#14532D]">
                {paddyCommonMsp?.mspPerQtl ? formatINR(paddyCommonMsp.mspPerQtl) : 'N/A'}
                <span className="text-xs font-sans font-normal text-stone-500"> / qtl</span>
              </div>
              <div className="text-xs text-stone-500">KMS 2026–27 · PIB Official</div>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-stone-500">Verified Paddy MSP (Grade A)</div>
              <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#14532D]">
                {paddyGradeAMsp?.mspPerQtl ? formatINR(paddyGradeAMsp.mspPerQtl) : 'N/A'}
                <span className="text-xs font-sans font-normal text-stone-500"> / qtl</span>
              </div>
              <div className="text-xs text-stone-500">KMS 2026–27 · CACP Benchmark</div>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-stone-500">Bihar District Coverage</div>
              <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-stone-900">
                8+ Districts
              </div>
              <div className="text-xs text-stone-500">Patna, Nalanda, Buxar, Gaya &amp; more</div>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-stone-500">Net Calculation Engine</div>
              <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-amber-700">
                3 Options
              </div>
              <div className="text-xs text-stone-500">Transport, loading &amp; fees deducted</div>
            </div>
          </div>
        </section>

        {/* A. THE PROBLEM & B. OUR SOLUTION (Interactive Preview + Crop Table) */}
        <section id="quick-try" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 aspect-[4/3]">
                <img
                  src="/src/assets/images/rice_grain_macro_1796452804006.jpg"
                  alt="Golden Bihar paddy and milled rice in woven jute sacks beside a brass weighing scale"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-amber-800">01. The Problem</div>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-stone-900">
                  Why the highest quoted rate rarely equals the highest income
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
                  A distant mandi quoting ₹150–₹200 more per quintal can yield less money in hand
                  after tractor freight, palledari (loading/unloading), and local market fees.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="text-xs font-semibold text-[#15803D]">
                  02. Interactive Net Return Preview
                </div>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-stone-900">
                  See how transport changes your real profit right now
                </h2>
              </div>

              {/* Interactive Quick-Try Controls */}
              <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Preview crop selection"
                    className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-[#FAFAF7] p-1"
                  >
                    {SUPPORTED_CROPS.map((crop) => {
                      const active = previewCrop === crop;
                      return (
                        <button
                          key={crop}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setPreviewCrop(crop)}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#14532D] text-white'
                              : 'text-stone-700 hover:bg-white'
                          }`}
                        >
                          {crop}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-xs text-stone-500">
                    Demonstration sample rates · 2026-12-03
                  </span>
                </div>

                {/* Interactive Sliders */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-y border-stone-100 py-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="sim-qty-slider" className="font-semibold text-stone-700">
                        Harvest Quantity
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#14532D]">
                        {simQty} quintals
                      </span>
                    </div>
                    <input
                      id="sim-qty-slider"
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={simQty}
                      onChange={(e) => setSimQty(Number(e.target.value))}
                      className="w-full accent-[#14532D] cursor-pointer"
                    />
                    <div className="flex items-center gap-1.5">
                      {[15, 35, 60].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSimQty(preset)}
                          className={`rounded px-2 py-0.5 text-[11px] font-mono transition-colors ${
                            simQty === preset
                              ? 'bg-[#14532D] text-white'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          {preset} qtl
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="sim-trans-slider" className="font-semibold text-stone-700">
                        Distant Mandi Tractor Freight
                      </label>
                      <span className="font-mono tabular-nums font-bold text-amber-800">
                        {formatINR(simDistantTransport)}
                      </span>
                    </div>
                    <input
                      id="sim-trans-slider"
                      type="range"
                      min={1500}
                      max={9500}
                      step={250}
                      value={simDistantTransport}
                      onChange={(e) => setSimDistantTransport(Number(e.target.value))}
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                    <div className="text-[11px] text-stone-500">
                      Drag to test how extra freight erodes a higher mandi quote
                    </div>
                  </div>
                </div>

                {/* Live Side-by-Side Comparison Output */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[simNear, simFar].map((opt) => {
                    const isWinner = opt.id === quickSimSummary.bestOptionId;
                    return (
                      <div
                        key={opt.id}
                        className={`rounded-lg border p-4 space-y-2 transition-colors ${
                          isWinner
                            ? 'border-[#14532D] bg-emerald-50/40'
                            : 'border-stone-200 bg-[#FAFAF7]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-stone-900 truncate">
                            {opt.label}
                          </span>
                          {isWinner ? (
                            <span className="text-[11px] font-bold text-[#14532D] shrink-0">
                              Higher Net Return
                            </span>
                          ) : null}
                        </div>
                        <div className="flex justify-between text-xs text-stone-600">
                          <span>Quoted ({formatINR(opt.sellingPricePerQtl)}/qtl)</span>
                          <span className="font-mono tabular-nums">
                            {formatINR(opt.grossRevenue)}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-amber-800">
                          <span>Transport &amp; Mandi Fees</span>
                          <span className="font-mono tabular-nums">
                            − {formatINR(opt.totalExpenses)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-stone-900">
                          <span>Estimated Net</span>
                          <span className="font-mono tabular-nums text-[#14532D]">
                            {formatINR(opt.netEarnings)}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-stone-600">
                          Net Realization: {formatINR(opt.netRealizationPerQtl, true)}/qtl
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-medium text-stone-700">
                    Spread:{' '}
                    <span className="font-mono tabular-nums font-bold text-[#14532D]">
                      {formatINR(quickSimSummary.spreadBetweenBestAndWorst)}
                    </span>{' '}
                    difference in hand
                  </span>
                  <button
                    type="button"
                    onClick={() => launchCalculator()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
                  >
                    Open Full 3-Option Calculator
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Interactive Sample Mandi Table */}
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-stone-800">
                    {previewCrop} Sample Rates (Click any row to calculate net profit)
                  </span>
                  <span className="text-stone-500">Demonstration Dataset</span>
                </div>
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Mandi / District</th>
                      <th className="px-4 py-2.5 font-medium">Variety</th>
                      <th className="px-4 py-2.5 font-medium text-right">Modal Price</th>
                      <th className="px-4 py-2.5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {sampleCropRows.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => launchCalculator(row)}
                        className="hover:bg-emerald-50/40 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-2.5 font-medium text-stone-900">
                          {row.mandiName}{' '}
                          <span className="text-stone-500 font-normal">· {row.district}</span>
                        </td>
                        <td className="px-4 py-2.5 text-stone-600">{row.variety}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[#14532D]">
                          {formatINR(row.modalPricePerQtl)}/qtl
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-xs font-semibold text-[#14532D] hover:underline">
                            Calculate →
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* C. HOW IT WORKS (Interactive Step Walkthrough) */}
        <section id="how-it-works" className="border-y border-stone-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="text-xs font-semibold text-[#15803D]">How It Works</div>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-stone-900">
                  Four clear steps from harvest estimate to selling decision
                </h2>
              </div>
              <span className="text-xs text-stone-500">Click any step to preview</span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const isSelected = activeHowStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveHowStep(idx)}
                    className={`rounded-xl border p-5 text-left space-y-2 transition-colors ${
                      isSelected
                        ? 'border-[#14532D] bg-emerald-50/40'
                        : 'border-stone-200 bg-[#FAFAF7] hover:border-stone-300'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold text-[#14532D]">{item.step}</div>
                    <h3 className="font-display text-base font-bold text-stone-900">{item.title}</h3>
                    <p className="text-sm text-stone-600 leading-relaxed">{item.body}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-stone-200 bg-[#FAFAF7] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="text-xs font-semibold text-[#14532D]">
                  Step {HOW_IT_WORKS_STEPS[activeHowStep].step} Practical Example
                </div>
                <div className="text-sm text-stone-800">
                  {HOW_IT_WORKS_STEPS[activeHowStep].example}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(HOW_IT_WORKS_STEPS[activeHowStep].targetPath)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
              >
                {HOW_IT_WORKS_STEPS[activeHowStep].actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* D. KEY FEATURES (Asymmetric Bento Grid) */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-[#15803D]">Platform Capabilities</div>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-stone-900">
                Tools designed around real Bihar mandi decisions
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0"
            >
              Launch Full Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Marquee 2-col card: Net Earnings Calculator */}
            <div className="md:col-span-2 rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
                  <Calculator className="h-4 w-4" />
                  <span>Smart Net Earnings Engine</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-stone-900">
                  Compare up to 3 selling options after every rupee of expense
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed max-w-2xl">
                  Calculate Gross Revenue, Total Expenses (Transport + Loading/Unloading + Market
                  Fees + Other), Net Earnings, and Net Realization per Quintal deterministically—no
                  guesswork.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-4">
                <span className="text-xs font-mono text-stone-500">
                  Formula: (Qty × Rate) − (Freight + Loading + Fees)
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/calculator')}
                  className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap"
                >
                  Open Profit Calculator →
                </button>
              </div>
            </div>

            {/* 1-col card: MSP Comparison */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <Scale className="h-4 w-4" />
                  <span>Verified MSP Benchmark</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-stone-900">
                  Official MSP comparison
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                  Check CACP / PIB Minimum Support Prices for Paddy Common (₹2,441), Paddy Grade A
                  (₹2,461), Wheat (₹2,585), and Maize (₹2,410) against mandi modal rates.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/insights')}
                  className="text-sm font-semibold text-[#14532D] hover:underline"
                >
                  Compare with MSP →
                </button>
              </div>
            </div>

            {/* 1-col card: Rice Mandi Price Comparison */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
                  <BarChart3 className="h-4 w-4" />
                  <span>Smart Mandi Intelligence</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-stone-900">
                  Rice mandi price comparison
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                  Filter Bihar mandis by district, commodity, variety, and source type. Log your own
                  local trader offer alongside market records.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/prices')}
                  className="text-sm font-semibold text-[#14532D] hover:underline"
                >
                  Explore Mandi Table →
                </button>
              </div>
            </div>

            {/* 1-col card: Market Trend Analysis */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
                  <TrendingUp className="h-4 w-4" />
                  <span>Period Spread &amp; Freshness</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-stone-900">
                  Market trend analysis
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                  Review historical modal price movement, high/low bounds, and district spreads
                  without misleading future price guarantees.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/insights')}
                  className="text-sm font-semibold text-[#14532D] hover:underline"
                >
                  View Market Trends →
                </button>
              </div>
            </div>

            {/* 1-col card: AI Assistant */}
            <div className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D]">
                  <Bot className="h-4 w-4" />
                  <span>FairHarvest Advisor</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-stone-900">
                  AI market assistant
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                  Ask plain-language questions about your calculated options, transport trade-offs,
                  and missing details—grounded strictly in your active data.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/advisor')}
                  className="text-sm font-semibold text-[#14532D] hover:underline"
                >
                  Ask FairHarvest Advisor →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* E. TRANSPARENCY SECTION */}
        <section className="border-y border-stone-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Data Integrity &amp; Source Transparency</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                  Clear separation between verified official figures and demonstration records
                </h2>
                <p className="text-base text-stone-600 leading-relaxed">
                  Trustworthy agricultural intelligence never pretends sample numbers are live mandi
                  feeds. FairHarvest AI attaches an explicit source tag and reporting date to every
                  price row.
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
                  <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
                    <div className="text-xs font-semibold text-[#14532D]">
                      Verified Official Data
                    </div>
                    <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                      Government of India MSP benchmarks (CACP / PIB / DFPD) and live CEDA
                      Agmarknet API (Ashoka University) records when CEDA_API_KEY is connected.
                    </p>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
                    <div className="text-xs font-semibold text-emerald-800">
                      Demonstration Sample
                    </div>
                    <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                      Structured Bihar mandi reference rates (dated 2026-12-03) clearly labelled as
                      demonstration records when live feeds are offline.
                    </p>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-4">
                    <div className="text-xs font-semibold text-amber-800">
                      User-Entered Offers
                    </div>
                    <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                      Farm-gate or local trader quotes entered directly by you for side-by-side net
                      realization comparisons.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 aspect-[4/3]">
                  <img
                    src="/src/assets/images/bihar_mandi_market_1796452804325.jpg"
                    alt="Farmers inspecting paddy grain samples in wooden trays at an organized agricultural grain mandi in Bihar"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PUBLIC EDUCATIONAL CONTENT SEO SECTION */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-[#15803D]">Farmer Knowledge Base</div>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-stone-900">
                Understand how Bihar grain pricing works before you sell
              </h2>
            </div>
            <a
              href="/guides"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/guides');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:underline"
            >
              Read All 5 Market Guides
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Understanding Rice Mandi Prices',
                desc: 'Why Swarna, Sona Masoori, and Katarni paddy quote at different rates across Bihar districts.',
                slug: 'rice-mandi-prices-bihar',
              },
              {
                title: 'What Is Modal Price?',
                desc: 'Why modal price represents the actual majority trade rate rather than outlier maximum bids.',
                slug: 'what-is-modal-price',
              },
              {
                title: 'Understanding Paddy MSP',
                desc: 'How KMS 2026–27 Common (₹2,441/qtl) and Grade A (₹2,461/qtl) MSP work at PACS vs. private mandis.',
                slug: 'understanding-msp',
              },
            ].map((guide) => (
              <a
                key={guide.slug}
                href={`/guides#${guide.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/guides#${guide.slug}`);
                }}
                className="rounded-xl border border-stone-200 bg-white p-5 hover:border-[#14532D]/40 transition-colors block"
              >
                <h3 className="font-display text-base font-bold text-stone-900">{guide.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{guide.desc}</p>
                <span className="mt-3 inline-block text-xs font-semibold text-[#14532D]">
                  Read guide →
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* F. FAQ SECTION */}
        <section id="faq" className="border-t border-stone-200 bg-white py-14">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-xs font-semibold text-[#15803D]">Frequently Asked Questions</div>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-stone-900">
              Answers on mandi rates, MSP, and net calculations
            </h2>

            <div className="mt-8 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-[#FAFAF7]">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.question} className="p-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left font-display text-base font-semibold text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 rounded"
                      aria-expanded={isOpen}
                    >
                      <span>{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-stone-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-stone-500" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm text-stone-600 leading-relaxed">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section id="contact" className="border-t border-stone-200 bg-[#FAFAF7] py-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-semibold text-[#15803D]">Contact &amp; Feedback</div>
                <h2 className="font-display text-2xl font-bold text-stone-900">
                  Suggest a Bihar mandi or report a price discrepancy
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Reach our agricultural data team at{' '}
                  <a
                    href="mailto:support@fairharvest.in"
                    className="font-medium text-[#14532D] underline"
                  >
                    support@fairharvest.in
                  </a>{' '}
                  or send feedback below.
                </p>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  className="rounded-xl border border-stone-200 bg-white p-6 space-y-4"
                  noValidate
                >
                  {contactSubmitted && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        Thank you. Your feedback for {contactDistrict} district has been recorded.
                      </span>
                    </div>
                  )}
                  {contactError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800"
                    >
                      {contactError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-stone-700 mb-1"
                      >
                        Your Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="farmer@example.com"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-district"
                        className="block text-xs font-medium text-stone-700 mb-1"
                      >
                        Bihar District
                      </label>
                      <select
                        id="contact-district"
                        value={contactDistrict}
                        onChange={(e) => setContactDistrict(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                      >
                        <option value="Patna">Patna</option>
                        <option value="Nalanda">Nalanda</option>
                        <option value="Vaishali">Vaishali</option>
                        <option value="Bhojpur">Bhojpur</option>
                        <option value="Buxar">Buxar</option>
                        <option value="Gaya">Gaya</option>
                        <option value="Muzaffarpur">Muzaffarpur</option>
                        <option value="Samastipur">Samastipur</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-stone-700 mb-1"
                    >
                      Message or Mandi Name
                    </label>
                    <textarea
                      id="contact-message"
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Share which mandi, crop variety, or feature would help your area..."
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors"
                  >
                    Send Feedback
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* G. QUIET FOOTER */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <FairHarvestLogo className="h-7 w-7" />
                <span className="font-display text-base font-bold text-[#14532D]">
                  FairHarvest AI
                </span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed max-w-sm">
                Agricultural market intelligence helping farmers in Bihar compare mandi prices,
                deduct transport and selling expenses, and evaluate official MSP benchmarks.
              </p>
            </div>

            <div>
              <div className="text-xs font-semibold text-stone-900 mb-3">Platform</div>
              <ul className="space-y-2 text-xs text-stone-600">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard')}
                    className="hover:text-[#14532D]"
                  >
                    Farmer Dashboard
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard/prices')}
                    className="hover:text-[#14532D]"
                  >
                    Mandi Price Comparison
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard/calculator')}
                    className="hover:text-[#14532D]"
                  >
                    Net Earnings Calculator
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard/advisor')}
                    className="hover:text-[#14532D]"
                  >
                    FairHarvest Advisor
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-semibold text-stone-900 mb-3">Data Sources</div>
              <ul className="space-y-2 text-xs text-stone-600">
                <li>CEDA Agmarknet API (Ashoka University)</li>
                <li>CACP &amp; PIB Official MSP Releases</li>
                <li>Dept. of Food &amp; Public Distribution</li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/guides')}
                    className="hover:text-[#14532D] underline"
                  >
                    Market Education Guides
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-semibold text-stone-900 mb-3">Legal &amp; Support</div>
              <ul className="space-y-2 text-xs text-stone-600">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-[#14532D]"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-[#14532D]"
                  >
                    Terms of Use
                  </button>
                </li>
                <li>
                  <a href="#contact" className="hover:text-[#14532D]">
                    Contact Support
                  </a>
                </li>
                <li>
                  <a href="/sitemap.xml" className="hover:text-[#14532D]">
                    XML Sitemap
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-6 text-xs text-stone-500">
            <div className="flex items-center gap-2">
              <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
              <span>FairHarvest AI · Know your market. Compare your options.</span>
            </div>
            <div>Demonstration mandi figures are clearly marked and never replace live mandi verification.</div>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-w-lg w-full rounded-xl border border-stone-200 bg-white p-6 space-y-4">
            <h2 id="legal-modal-title" className="font-display text-lg font-bold text-stone-900">
              {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
            </h2>
            {legalModal === 'privacy' ? (
              <p className="text-sm text-stone-600 leading-relaxed">
                FairHarvest AI stores your farmer profile, saved comparisons, and entered local
                trader offers locally in your browser via localStorage. Questions submitted to
                FairHarvest Advisor are sent securely to our server-side API solely to generate your
                market explanation and are never used to expose personal farmer records to search
                engines (private dashboard views enforce noindex).
              </p>
            ) : (
              <p className="text-sm text-stone-600 leading-relaxed">
                FairHarvest AI provides decision-support tools for informational purposes. Verified
                official MSP figures reflect Government of India announcements for eligible FAQ
                grain, while demonstration mandi records are labelled clearly whenever live
                Agmarknet feeds are disconnected. Always confirm final weighment, moisture cuts,
                and settlement terms directly at the mandi or PACS centre.
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
