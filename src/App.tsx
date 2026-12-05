import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, X } from 'lucide-react';
import {
  BIHAR_DISTRICTS,
  DEMONSTRATION_MANDI_RECORDS,
  DEMONSTRATION_TRENDS,
  OFFICIAL_MSP_CATALOG,
} from './data/biharMarketData';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import {
  addBuyerEnquiry,
  addUserOffer,
  deleteComparisonRecord,
  loadBuyerEnquiries,
  loadFarmerProfile,
  loadSavedComparisons,
  loadUserOffers,
  removeUserOffer,
  saveComparisonRecord,
  saveFarmerProfile,
} from './services/comparisonStorageService';
import { fetchMarketDataset } from './services/marketDataService';
import type {
  BiharDistrict,
  BuyerEnquiryDemo,
  FarmerProfile,
  MandiPriceRecord,
  MarketDatasetResponse,
  SavedComparison,
  SellingOptionInput,
  SupportedCrop,
} from './types/market';
import { LandingPage } from './components/LandingPage';
import { GuidesPage } from './components/GuidesPage';
import {
  DashboardLayout,
  type DashboardRoute,
} from './components/dashboard/DashboardLayout';
import { OverviewPanel } from './components/dashboard/OverviewPanel';
import { MarketPricesPanel } from './components/dashboard/MarketPricesPanel';
import { CompareMarketsPanel } from './components/dashboard/CompareMarketsPanel';
import { ProfitCalculatorPanel } from './components/dashboard/ProfitCalculatorPanel';
import { MarketInsightsPanel } from './components/dashboard/MarketInsightsPanel';
import { AdvisorPanel } from './components/dashboard/AdvisorPanel';
import { SavedComparisonsPanel } from './components/dashboard/SavedComparisonsPanel';

const DASHBOARD_ROUTES: DashboardRoute[] = [
  '/dashboard',
  '/dashboard/prices',
  '/dashboard/compare',
  '/dashboard/calculator',
  '/dashboard/insights',
  '/dashboard/advisor',
  '/dashboard/saved',
];

function normalizePath(rawPath: string): string {
  const clean = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return clean;
}

function isDashboardRoute(path: string): path is DashboardRoute {
  return (DASHBOARD_ROUTES as string[]).includes(path);
}

function DashboardMetaController({ activeRoute }: { activeRoute: DashboardRoute }) {
  useDocumentMeta({
    title: 'Farmer Workspace – FairHarvest AI',
    description:
      'Private farmer market intelligence workspace for comparing Bihar mandi prices, net earnings, and MSP benchmarks.',
    robots: 'noindex, nofollow',
    canonicalPath: activeRoute,
  });
  return null;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [profile, setProfile] = useState<FarmerProfile>(() => loadFarmerProfile());
  const [userOffers, setUserOffers] = useState<MandiPriceRecord[]>(() => loadUserOffers());
  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>(() =>
    loadSavedComparisons()
  );
  const [buyerEnquiries, setBuyerEnquiries] = useState<BuyerEnquiryDemo[]>(() =>
    loadBuyerEnquiries()
  );
  const [toastMessage, setToastMessage] = useState<string>('');

  const [dataset, setDataset] = useState<MarketDatasetResponse>({
    sourceMode: 'demonstration',
    liveApiConnected: false,
    sourceNote: 'Loading Bihar market dataset...',
    latestDate: '2026-12-03',
    records: DEMONSTRATION_MANDI_RECORDS,
    trends: DEMONSTRATION_TRENDS,
    mspCatalog: OFFICIAL_MSP_CATALOG,
    apiDiagnostics: {
      provider: 'CEDA Agmarknet API (Ashoka University)',
      baseUrl: 'https://api.ceda.ashoka.edu.in/v1',
      connected: false,
      hasApiKey: false,
      message: 'Checking CEDA Agmarknet API connection...',
      checkedAt: new Date().toISOString(),
    },
  });
  const [loadingMarket, setLoadingMarket] = useState<boolean>(true);
  const [marketError, setMarketError] = useState<string>('');

  const [calcOptions, setCalcOptions] = useState<SellingOptionInput[]>(() => {
    const qty = loadFarmerProfile().availableForSaleQtl;
    return [
      {
        id: 'opt-1',
        label: 'Fatuha Bazar Samiti (Patna)',
        sourceType: 'mandi_reference',
        mandiRecordId: 'demo-paddy-patna-fatuha',
        quantityQtl: qty,
        sellingPricePerQtl: 2290,
        transportationCost: 1450,
        loadingUnloadingCost: 700,
        marketFees: 650,
        otherExpenses: 150,
      },
      {
        id: 'opt-2',
        label: 'Bihta Grain Mandi (Patna)',
        sourceType: 'mandi_reference',
        mandiRecordId: 'demo-paddy-patna-bihta',
        quantityQtl: qty,
        sellingPricePerQtl: 2485,
        transportationCost: 5400,
        loadingUnloadingCost: 1200,
        marketFees: 1700,
        otherExpenses: 450,
      },
      {
        id: 'opt-3',
        label: 'Local Farm-Gate Trader',
        sourceType: 'local_trader',
        quantityQtl: qty,
        sellingPricePerQtl: 2210,
        transportationCost: 0,
        loadingUnloadingCost: 0,
        marketFees: 0,
        otherExpenses: 0,
      },
    ];
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const loadMarketData = useCallback(async (forceRefresh = false) => {
    setLoadingMarket(true);
    setMarketError('');
    try {
      const data = await fetchMarketDataset(forceRefresh);
      setDataset(data);
    } catch (err) {
      setMarketError(
        err instanceof Error
          ? err.message
          : 'Could not refresh server market dataset; displaying local demonstration dataset.'
      );
    } finally {
      setLoadingMarket(false);
    }
  }, []);

  useEffect(() => {
    loadMarketData(false);
  }, [loadMarketData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const hashPart = path.includes('#') ? `#${path.split('#')[1]}` : '';
    const normalized = normalizePath(path);
    const targetUrl = `${normalized}${hashPart}`;
    if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setCurrentPath(normalized);
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart.slice(1));
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo(0, 0);
        }
      }, 60);
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  const handleUpdateProfile = (next: FarmerProfile) => {
    setProfile(next);
    saveFarmerProfile(next);
    setCalcOptions((prev) =>
      prev.map((opt) => ({
        ...opt,
        quantityQtl: next.availableForSaleQtl,
      }))
    );
    showToast(`Active profile set to ${next.crop} · ${next.district} (${next.availableForSaleQtl} qtl)`);
  };

  const handleAddUserOffer = (offer: MandiPriceRecord) => {
    setUserOffers(addUserOffer(offer));
    showToast(`Added "${offer.mandiName}" to your offers.`);
  };

  const handleRemoveUserOffer = (id: string) => {
    setUserOffers(removeUserOffer(id));
    showToast('Removed local trader offer.');
  };

  const handleSendToCalculator = (record: MandiPriceRecord, slotIndex = 0) => {
    const safeSlot = Math.max(0, Math.min(2, slotIndex));
    const qty = profile.availableForSaleQtl;
    const dist = record.estimatedDistanceKm ?? 20;
    const isLocalGate = record.recordType === 'user_offer' && dist === 0;
    const estTransport = isLocalGate ? 0 : Math.round(dist * 75);
    const estLoading = isLocalGate ? 0 : Math.round(qty * 25);
    const estFees = isLocalGate ? 0 : Math.round(qty * record.modalPricePerQtl * 0.01);

    setCalcOptions((prev) => {
      const updated = [...prev];
      updated[safeSlot] = {
        ...updated[safeSlot],
        label: `${record.mandiName} (${record.district})`,
        sourceType:
          record.recordType === 'user_offer' ? 'local_trader' : 'mandi_reference',
        mandiRecordId: record.id,
        quantityQtl: qty,
        sellingPricePerQtl: record.modalPricePerQtl,
        transportationCost: estTransport,
        loadingUnloadingCost: estLoading,
        marketFees: estFees,
        otherExpenses: 0,
      };
      return updated;
    });
    showToast(`Loaded ${record.mandiName} into Option ${safeSlot + 1}.`);
    navigate('/dashboard/calculator');
  };

  const handleLaunchWithSample = (
    crop: SupportedCrop,
    quantityQtl: number,
    record?: MandiPriceRecord
  ) => {
    const resolvedDistrict: BiharDistrict =
      record && (BIHAR_DISTRICTS as string[]).includes(record.district)
        ? (record.district as BiharDistrict)
        : record
          ? 'Other'
          : profile.district;

    const nextProfile: FarmerProfile = {
      ...profile,
      crop,
      harvestedQuantityQtl: Math.max(profile.harvestedQuantityQtl, quantityQtl),
      availableForSaleQtl: quantityQtl,
      district: resolvedDistrict,
    };
    setProfile(nextProfile);
    saveFarmerProfile(nextProfile);

    const cropRecords = dataset.records.filter((r) => r.commodity === crop);
    const first = record || cropRecords[0];
    const second =
      cropRecords.find((r) => r.id !== first?.id) || cropRecords[1] || first;

    if (first && second) {
      setCalcOptions([
        {
          id: 'opt-1',
          label: `${first.mandiName} (${first.district})`,
          sourceType: 'mandi_reference',
          mandiRecordId: first.id,
          quantityQtl,
          sellingPricePerQtl: first.modalPricePerQtl,
          transportationCost: Math.round((first.estimatedDistanceKm ?? 20) * 75),
          loadingUnloadingCost: Math.round(quantityQtl * 25),
          marketFees: Math.round(quantityQtl * first.modalPricePerQtl * 0.01),
          otherExpenses: 0,
        },
        {
          id: 'opt-2',
          label: `${second.mandiName} (${second.district})`,
          sourceType: 'mandi_reference',
          mandiRecordId: second.id,
          quantityQtl,
          sellingPricePerQtl: second.modalPricePerQtl,
          transportationCost: Math.round((second.estimatedDistanceKm ?? 35) * 95),
          loadingUnloadingCost: Math.round(quantityQtl * 30),
          marketFees: Math.round(quantityQtl * second.modalPricePerQtl * 0.012),
          otherExpenses: 250,
        },
        {
          id: 'opt-3',
          label: 'Local Farm-Gate Trader',
          sourceType: 'local_trader',
          quantityQtl,
          sellingPricePerQtl: Math.round(first.modalPricePerQtl * 0.96),
          transportationCost: 0,
          loadingUnloadingCost: 0,
          marketFees: 0,
          otherExpenses: 0,
        },
      ]);
    }
    showToast(`Loaded ${crop} (${quantityQtl} qtl) into Profit Calculator.`);
    navigate('/dashboard/calculator');
  };

  const handleSaveComparison = (comparison: SavedComparison) => {
    setSavedComparisons(saveComparisonRecord(comparison));
    showToast(`Saved "${comparison.title}" to My Saved Comparisons.`);
  };

  const handleDeleteComparison = (id: string) => {
    setSavedComparisons(deleteComparisonRecord(id));
    showToast('Deleted saved comparison.');
  };

  const handleLoadComparison = (options: SellingOptionInput[]) => {
    setCalcOptions(options);
    showToast('Loaded saved comparison into Profit Calculator.');
    navigate('/dashboard/calculator');
  };

  const handleAddEnquiry = (enquiry: BuyerEnquiryDemo) => {
    setBuyerEnquiries(addBuyerEnquiry(enquiry));
    showToast('Demonstration selling enquiry saved locally.');
  };

  if (currentPath === '/guides') {
    return <GuidesPage onNavigate={navigate} />;
  }

  if (currentPath.startsWith('/dashboard')) {
    const activeRoute: DashboardRoute = isDashboardRoute(currentPath)
      ? currentPath
      : '/dashboard';

    return (
      <>
        <DashboardMetaController activeRoute={activeRoute} />
        <DashboardLayout
          activeRoute={activeRoute}
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          savedCount={savedComparisons.length}
          onNavigate={navigate}
        >
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#14532D] shrink-0" />
                {toastMessage}
              </span>
              <button
                type="button"
                onClick={() => setToastMessage('')}
                aria-label="Dismiss notice"
                className="rounded p-0.5 text-emerald-800 hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {loadingMarket && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-xs text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532D]" />
              Loading Bihar market records and official MSP benchmarks...
            </div>
          )}

          {marketError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <span>{marketError}</span>
              <button
                type="button"
                onClick={() => loadMarketData(true)}
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {activeRoute === '/dashboard' && (
            <OverviewPanel
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              records={dataset.records}
              mspCatalog={dataset.mspCatalog}
              savedCount={savedComparisons.length}
              latestDate={dataset.latestDate}
              sourceMode={dataset.sourceMode}
              apiDiagnostics={dataset.apiDiagnostics}
              refreshingMarket={loadingMarket}
              onRefreshMarketData={() => loadMarketData(true)}
              onSelectTab={navigate}
            />
          )}

          {activeRoute === '/dashboard/prices' && (
            <MarketPricesPanel
              profile={profile}
              records={dataset.records}
              userOffers={userOffers}
              mspCatalog={dataset.mspCatalog}
              latestDate={dataset.latestDate}
              sourceMode={dataset.sourceMode}
              apiDiagnostics={dataset.apiDiagnostics}
              refreshingMarket={loadingMarket}
              onRefreshMarketData={() => loadMarketData(true)}
              onAddUserOffer={handleAddUserOffer}
              onRemoveUserOffer={handleRemoveUserOffer}
              onSendToCalculator={handleSendToCalculator}
            />
          )}

          {activeRoute === '/dashboard/compare' && (
            <CompareMarketsPanel
              profile={profile}
              records={dataset.records}
              userOffers={userOffers}
              enquiries={buyerEnquiries}
              onAddUserOffer={handleAddUserOffer}
              onSubmitEnquiry={handleAddEnquiry}
              onSendToCalculator={handleSendToCalculator}
            />
          )}

          {activeRoute === '/dashboard/calculator' && (
            <ProfitCalculatorPanel
              profile={profile}
              records={dataset.records}
              userOffers={userOffers}
              options={calcOptions}
              onChangeOptions={setCalcOptions}
              onSaveComparison={handleSaveComparison}
              onAskAdvisor={() => navigate('/dashboard/advisor')}
            />
          )}

          {activeRoute === '/dashboard/insights' && (
            <MarketInsightsPanel
              profile={profile}
              records={dataset.records}
              trends={dataset.trends}
              mspCatalog={dataset.mspCatalog}
              latestDate={dataset.latestDate}
              sourceMode={dataset.sourceMode}
            />
          )}

          {activeRoute === '/dashboard/advisor' && (
            <AdvisorPanel
              profile={profile}
              records={dataset.records}
              userOffers={userOffers}
              mspCatalog={dataset.mspCatalog}
              options={calcOptions}
              sourceMode={dataset.sourceMode}
            />
          )}

          {activeRoute === '/dashboard/saved' && (
            <SavedComparisonsPanel
              comparisons={savedComparisons}
              onDelete={handleDeleteComparison}
              onLoadIntoCalculator={handleLoadComparison}
              onGoToCalculator={() => navigate('/dashboard/calculator')}
            />
          )}
        </DashboardLayout>
      </>
    );
  }

  return (
    <LandingPage
      onNavigate={navigate}
      onLaunchWithSample={handleLaunchWithSample}
    />
  );
}
