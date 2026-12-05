import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardList, Handshake, ArrowRight } from 'lucide-react';
import { BIHAR_DISTRICTS, SUPPORTED_CROPS } from '../../data/biharMarketData';
import { formatINR } from '../../services/earningsService';
import { getRecordTypeLabel } from '../../services/marketDataService';
import type {
  BiharDistrict,
  BuyerEnquiryDemo,
  FarmerProfile,
  MandiPriceRecord,
  SupportedCrop,
} from '../../types/market';

interface CompareMarketsPanelProps {
  profile: FarmerProfile;
  records: MandiPriceRecord[];
  userOffers: MandiPriceRecord[];
  enquiries: BuyerEnquiryDemo[];
  onAddUserOffer: (offer: MandiPriceRecord) => void;
  onSubmitEnquiry: (enquiry: BuyerEnquiryDemo) => void;
  onSendToCalculator: (record: MandiPriceRecord) => void;
}

export function CompareMarketsPanel({
  profile,
  records,
  userOffers,
  enquiries,
  onAddUserOffer,
  onSubmitEnquiry,
  onSendToCalculator,
}: CompareMarketsPanelProps) {
  // Quick Local Trader Quote Comparison
  const [traderLabel, setTraderLabel] = useState('Local Village Trader Offer');
  const [traderPrice, setTraderPrice] = useState('2200');
  const [traderDistrict, setTraderDistrict] = useState<BiharDistrict>(profile.district);
  const [offerSaved, setOfferSaved] = useState(false);

  // Demonstration Buyer Enquiry Form
  const [farmerName, setFarmerName] = useState('');
  const [eqDistrict, setEqDistrict] = useState<BiharDistrict>(profile.district);
  const [eqCrop, setEqCrop] = useState<SupportedCrop>(profile.crop);
  const [eqQuantity, setEqQuantity] = useState(String(profile.availableForSaleQtl));
  const [eqExpectedPrice, setEqExpectedPrice] = useState('2420');
  const [eqGrade, setEqGrade] = useState<string>(profile.riceGrade);
  const [eqPickup, setEqPickup] = useState<'Farm Gate' | 'Mandi Delivery'>('Farm Gate');
  const [eqError, setEqError] = useState('');
  const [eqSaved, setEqSaved] = useState(false);

  useEffect(() => {
    setTraderDistrict(profile.district);
    setEqDistrict(profile.district);
    setEqCrop(profile.crop);
    setEqQuantity(String(profile.availableForSaleQtl));
    setEqGrade(profile.riceGrade);
  }, [profile]);

  const cropMandiList = records
    .filter((r) => r.commodity === profile.crop)
    .sort((a, b) => b.modalPricePerQtl - a.modalPricePerQtl);

  const cropUserOffers = userOffers.filter((u) => u.commodity === profile.crop);

  const handleSaveTraderQuote = (e: FormEvent) => {
    e.preventDefault();
    const price = Number(traderPrice);
    if (!traderLabel.trim() || !Number.isFinite(price) || price <= 0) return;

    onAddUserOffer({
      id: `user-offer-${Date.now()}`,
      mandiName: traderLabel.trim(),
      district: traderDistrict,
      commodity: profile.crop,
      variety: 'User-Entered Trader Quote',
      paddyCategory: profile.crop === 'Rice (Paddy)' ? 'Common' : 'N/A',
      minPricePerQtl: price,
      maxPricePerQtl: price,
      modalPricePerQtl: price,
      reportingDate: new Date().toISOString().split('T')[0],
      dataSource: 'User-Entered Selling Offer',
      recordType: 'user_offer',
      estimatedDistanceKm: 0,
    });
    setOfferSaved(true);
    setTimeout(() => setOfferSaved(false), 3000);
  };

  const handleEnquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    setEqError('');
    setEqSaved(false);

    const qty = Number(eqQuantity);
    const price = Number(eqExpectedPrice);
    if (!farmerName.trim()) {
      setEqError('Please enter your name or village reference.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setEqError('Quantity must be greater than 0 quintals.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setEqError('Expected price must be greater than ₹0 per quintal.');
      return;
    }

    onSubmitEnquiry({
      id: `enq-demo-${Date.now()}`,
      farmerName: farmerName.trim(),
      district: eqDistrict,
      crop: eqCrop,
      quantityQtl: qty,
      expectedPricePerQtl: price,
      grade: eqGrade.trim() || 'Standard',
      pickupPreference: eqPickup,
      createdAt: new Date().toISOString(),
    });
    setFarmerName('');
    setEqSaved(true);
  };

  const referenceQuote = Number(traderPrice) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-stone-900">
          Compare Markets &amp; Selling Opportunities
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Benchmark a local trader quote directly against {profile.crop} mandi prices across Bihar.
        </p>
      </div>

      {/* Local Trader vs Mandi Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
            <Handshake className="h-4 w-4" />
            <span>Compare Local Trader Offer</span>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            Enter a price quoted by a local aggregator or rice mill agent to immediately view the
            per-quintal difference against available Bihar mandis.
          </p>

          <form onSubmit={handleSaveTraderQuote} className="space-y-3">
            <div>
              <label htmlFor="cm-label" className="block text-xs font-medium text-stone-700 mb-1">
                Offer Label
              </label>
              <input
                id="cm-label"
                type="text"
                value={traderLabel}
                onChange={(e) => setTraderLabel(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="cm-district"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  District
                </label>
                <select
                  id="cm-district"
                  value={traderDistrict}
                  onChange={(e) => setTraderDistrict(e.target.value as BiharDistrict)}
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
                <label
                  htmlFor="cm-price"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Offered Price (₹/Qtl)
                </label>
                <input
                  id="cm-price"
                  type="number"
                  min="1"
                  value={traderPrice}
                  onChange={(e) => setTraderPrice(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
            >
              Save Trader Offer to Workspace
            </button>

            {offerSaved && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved as User-Entered Selling Offer.
              </div>
            )}
          </form>

          {cropUserOffers.length > 0 && (
            <div className="border-t border-stone-200 pt-4 space-y-2">
              <div className="text-xs font-semibold text-stone-800">
                Your Saved Offers ({profile.crop})
              </div>
              {cropUserOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-stone-900">{offer.mandiName}</div>
                    <div className="text-stone-500">
                      {offer.district} · User-Entered Offer
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono tabular-nums font-bold text-amber-900">
                      {formatINR(offer.modalPricePerQtl)}/qtl
                    </div>
                    <button
                      type="button"
                      onClick={() => onSendToCalculator(offer)}
                      className="text-[11px] font-semibold text-[#14532D] hover:underline"
                    >
                      Load in Calculator
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mandi Comparison List vs Trader Quote */}
        <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-stone-900">
                {profile.crop} Mandis vs. Your Quote ({formatINR(referenceQuote)}/qtl)
              </h2>
              <p className="text-xs text-stone-500">
                Gross spread before subtracting transport &amp; loading costs
              </p>
            </div>
          </div>

          <div className="divide-y divide-stone-100">
            {cropMandiList.map((mandi) => {
              const diff = mandi.modalPricePerQtl - referenceQuote;
              const estTotalGrossDiff = diff * profile.availableForSaleQtl;
              return (
                <div
                  key={mandi.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-stone-900">
                      {mandi.mandiName}{' '}
                      <span className="font-normal text-stone-500">· {mandi.district}</span>
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      {mandi.variety} · {getRecordTypeLabel(mandi.recordType)} · ~
                      {mandi.estimatedDistanceKm ?? 'N/A'} km
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-stone-900">
                        {formatINR(mandi.modalPricePerQtl)}/qtl
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          diff >= 0 ? 'text-emerald-800' : 'text-red-700'
                        }`}
                      >
                        {diff >= 0 ? `+${formatINR(diff)}` : formatINR(diff)}/qtl (
                        {diff >= 0
                          ? `+${formatINR(estTotalGrossDiff)}`
                          : formatINR(estTotalGrossDiff)}{' '}
                        gross)
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSendToCalculator(mandi)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-50 whitespace-nowrap"
                    >
                      Compare Net
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Future-Ready Buyer Discovery & Demonstration Enquiry Module */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-700">
              <ClipboardList className="h-4 w-4 text-[#14532D]" />
              <span>Future-Ready Buyer Discovery (Demonstration Module)</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-stone-900">
              Structured Selling Lot Enquiry Form
            </h2>
            <p className="mt-1 text-xs text-stone-600 max-w-2xl">
              Preview how FairHarvest AI structures farmer harvest listings for future verified FPO
              and mill buyer matching. No live buyer directory or payments are active in this
              version—submitted enquiries stay saved locally as demonstrations.
            </p>
          </div>
          <span className="text-xs font-medium text-amber-800">
            Unverified Demonstration Workflow
          </span>
        </div>

        <form onSubmit={handleEnquirySubmit} className="space-y-4" noValidate>
          {eqError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {eqError}
            </div>
          )}
          {eqSaved && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Demonstration lot enquiry recorded locally. Direct buyer settlements are outside
                this initial version.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="eq-name" className="block text-xs font-medium text-stone-700 mb-1">
                Farmer / Village Reference
              </label>
              <input
                id="eq-name"
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="e.g. Ramesh Kumar · Bikram Block"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                required
              />
            </div>

            <div>
              <label
                htmlFor="eq-district"
                className="block text-xs font-medium text-stone-700 mb-1"
              >
                District
              </label>
              <select
                id="eq-district"
                value={eqDistrict}
                onChange={(e) => setEqDistrict(e.target.value as BiharDistrict)}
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
              <label htmlFor="eq-crop" className="block text-xs font-medium text-stone-700 mb-1">
                Crop
              </label>
              <select
                id="eq-crop"
                value={eqCrop}
                onChange={(e) => setEqCrop(e.target.value as SupportedCrop)}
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
              <label htmlFor="eq-qty" className="block text-xs font-medium text-stone-700 mb-1">
                Available Quantity (Qtl)
              </label>
              <input
                id="eq-qty"
                type="number"
                min="1"
                value={eqQuantity}
                onChange={(e) => setEqQuantity(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                required
              />
            </div>

            <div>
              <label htmlFor="eq-price" className="block text-xs font-medium text-stone-700 mb-1">
                Expected Price (₹/Qtl)
              </label>
              <input
                id="eq-price"
                type="number"
                min="1"
                value={eqExpectedPrice}
                onChange={(e) => setEqExpectedPrice(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900"
                required
              />
            </div>

            <div>
              <label htmlFor="eq-pickup" className="block text-xs font-medium text-stone-700 mb-1">
                Delivery Preference
              </label>
              <select
                id="eq-pickup"
                value={eqPickup}
                onChange={(e) =>
                  setEqPickup(e.target.value as 'Farm Gate' | 'Mandi Delivery')
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              >
                <option value="Farm Gate">Farm Gate Pickup</option>
                <option value="Mandi Delivery">Mandi / Mill Delivery</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              aria-label="Grain variety or grade"
              value={eqGrade}
              onChange={(e) => setEqGrade(e.target.value)}
              placeholder="Variety / Grade (e.g. Swarna Common, 14% moisture)"
              className="w-full sm:w-80 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-800"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#14532D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
            >
              Submit Demo Enquiry
            </button>
          </div>
        </form>

        {enquiries.length > 0 && (
          <div className="border-t border-stone-200 pt-4">
            <div className="text-xs font-semibold text-stone-800 mb-2">
              Saved Demonstration Enquiries ({enquiries.length})
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {enquiries.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-stone-200 bg-[#FAFAF7] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-stone-900">
                    <span>
                      {item.crop} · {item.quantityQtl} qtl
                    </span>
                    <span className="font-mono tabular-nums text-[#14532D]">
                      Target {formatINR(item.expectedPricePerQtl)}/qtl
                    </span>
                  </div>
                  <div className="text-stone-600">
                    {item.farmerName} · {item.district} · {item.pickupPreference}
                  </div>
                  <div className="text-[11px] text-amber-800">
                    Demonstration Listing (No live buyer match)
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
