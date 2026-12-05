import { useEffect } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { PublicHeader } from './PublicHeader';

interface GuidesPageProps {
  onNavigate: (path: string) => void;
}

const GUIDE_ARTICLES = [
  {
    id: 'rice-mandi-prices-bihar',
    title: 'Understanding Rice Mandi Prices in Bihar',
    readTime: '4 min read',
    summary:
      'Why paddy quotes vary across districts like Patna, Nalanda, Buxar, and Gaya depending on variety, moisture content, and mill demand.',
    points: [
      'In Bihar, paddy is traded across Bazar Samitis, local rice mill catchment yards, and Primary Agricultural Credit Societies (PACS).',
      'Common medium-grain varieties (such as Swarna / MTU-7029) trade separately from fine varieties (Sona Masoori) and regional aromatic varieties (Katarni).',
      'Always compare quotes for the exact same grain grade and moisture threshold—traders often apply a 1–3 kg per quintal weight deduction for high-moisture lots.',
    ],
  },
  {
    id: 'what-is-modal-price',
    title: 'What Is Modal Price (vs. Minimum and Maximum Price)?',
    readTime: '3 min read',
    summary:
      'Mandi bulletins publish three daily numbers: minimum, maximum, and modal price. Relying on the maximum price alone can mislead your estimate.',
    points: [
      'Minimum Price reflects the lowest-quality or high-moisture lots sold in that mandi on the reporting date.',
      'Maximum Price reflects only the finest, driest, clean lots that command top buyer bids—often a small fraction of total arrivals.',
      'Modal Price is the rate at which the largest volume of standard Fair Average Quality (FAQ) crop actually traded. It is the most realistic baseline for planning.',
    ],
  },
  {
    id: 'understanding-msp',
    title: 'Understanding Paddy MSP and Procurement Reality',
    readTime: '4 min read',
    summary:
      'How the Government of India announces Minimum Support Price (MSP) and why MSP does not automatically mean every private buyer pays that rate.',
    points: [
      'The Commission for Agricultural Costs and Prices (CACP) recommends MSP each season—for KMS 2026–27, Paddy (Common) MSP is ₹2,441/qtl and Paddy (Grade A) MSP is ₹2,461/qtl.',
      'MSP is realized when selling eligible Fair Average Quality grain through registered government procurement agencies or PACS within active procurement windows.',
      'Private mandi traders are not legally bound to purchase at MSP, which is why tracking both official MSP and net realization at nearby mandis is essential.',
    ],
  },
  {
    id: 'transportation-impact',
    title: 'How Transportation and Mandi Expenses Reduce Net Earnings',
    readTime: '3 min read',
    summary:
      'A ₹120/quintal higher headline price 45 km away can leave you with less money in hand than a closer market once tractor hire, labour, and commissions are deducted.',
    points: [
      'Freight scales by distance and vehicle load: hiring a tractor-trolley or mini-pickup for 35 quintals to a distant mandi can easily add ₹2,500–₹4,200.',
      'Loading/unloading charges (palledari), weighbridge fees, gunny bag deductions, and market commissions quietly erode ₹40–₹90 per quintal.',
      'Always compare Net Realization per Quintal = (Gross Revenue − Total Expenses) ÷ Quantity before loading your harvest.',
    ],
  },
  {
    id: 'how-to-compare-markets',
    title: 'How to Compare Agricultural Markets Step by Step',
    readTime: '3 min read',
    summary:
      'A repeatable four-step routine farmers can follow before accepting a local trader offer or booking transport to a district mandi.',
    points: [
      'Step 1: Measure your marketable surplus in quintals after household retention and confirm variety/grade.',
      'Step 2: Check the modal price (not just max price) across 2–3 nearby mandis and note the reporting date and source.',
      'Step 3: Ask a local village trader for a firm farm-gate quote with zero transport cost.',
      'Step 4: Run all three options through the FairHarvest Smart Net Earnings Engine to identify the highest rupee return in hand.',
    ],
  },
];

export function GuidesPage({ onNavigate }: GuidesPageProps) {
  useDocumentMeta({
    title: 'Bihar Rice Mandi & MSP Guides – FairHarvest AI',
    description:
      'Learn how modal price works, how official paddy MSP applies in Bihar, and how transport costs affect farmer net earnings.',
    robots: 'index, follow',
    canonicalPath: '/guides',
  });

  useEffect(() => {
    const hashId = window.location.hash.replace(/^#/, '');
    if (hashId) {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, []);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Farmer Guides',
        item: `${window.location.origin}/guides`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#1C1917]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <PublicHeader currentPath="/guides" onNavigate={onNavigate} />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-stone-500">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#14532D] hover:underline"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-stone-800 font-medium">Agricultural Market Guides</span>
        </nav>

        <header className="mb-10 border-b border-stone-200 pb-8">
          <div className="flex items-center gap-2 text-xs font-medium text-[#15803D] mb-2">
            <BookOpen className="h-4 w-4" />
            <span>Bihar Farmer Knowledge Base</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 text-balance">
            Practical Guides to Mandi Prices, MSP &amp; Net Earnings
          </h1>
          <p className="mt-3 text-base text-stone-600 leading-relaxed max-w-2xl">
            Plain-language explanations built for small and marginal rice, wheat, maize, and potato
            farmers in Bihar—covering how prices are quoted and how to calculate what actually stays
            in your pocket.
          </p>
        </header>

        <div className="space-y-8">
          {GUIDE_ARTICLES.map((article, idx) => (
            <article
              key={article.id}
              id={article.id}
              className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8"
            >
              <div className="flex items-center gap-2 text-xs text-stone-500 mb-2">
                <span>0{idx + 1}. Guide</span>
                <span aria-hidden="true">·</span>
                <span>{article.readTime}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900">
                {article.title}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
                {article.summary}
              </p>
              <ul className="mt-4 space-y-2.5 border-t border-stone-100 pt-4 text-sm text-stone-700 leading-relaxed">
                {article.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#15803D] shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <section className="mt-12 rounded-xl border border-stone-200 bg-[#14532D] p-6 sm:p-8 text-white">
          <h2 className="font-display text-2xl font-bold">
            Put these numbers to work for your harvest
          </h2>
          <p className="mt-2 text-sm text-emerald-100 max-w-xl">
            Compare Bihar mandi prices, deduct actual tractor and loading charges, and verify official
            MSP side by side in the FairHarvest Farmer Dashboard.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard/calculator')}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-400 transition-colors"
            >
              Open Profit Calculator
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard/prices')}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Browse Mandi Prices
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
