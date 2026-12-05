export type BiharDistrict =
  | 'Patna'
  | 'Nalanda'
  | 'Vaishali'
  | 'Bhojpur'
  | 'Buxar'
  | 'Gaya'
  | 'Muzaffarpur'
  | 'Samastipur'
  | 'Other';

export type SupportedCrop = 'Rice (Paddy)' | 'Wheat' | 'Maize' | 'Potato';

export type RecordDataType = 'verified_official' | 'demonstration' | 'user_offer';

export type RiceGrade =
  | 'Common'
  | 'Grade A'
  | 'Sona Masoori / Fine'
  | 'Katarni / Aromatic'
  | 'Unknown';

export interface FarmerProfile {
  district: BiharDistrict;
  crop: SupportedCrop;
  harvestedQuantityQtl: number;
  riceGrade: RiceGrade;
  availableForSaleQtl: number;
  preferredDistanceKm?: number;
}

export interface MandiPriceRecord {
  id: string;
  mandiName: string;
  district: string;
  commodity: SupportedCrop;
  variety: string;
  paddyCategory?: 'Common' | 'Grade A' | 'N/A';
  minPricePerQtl: number;
  maxPricePerQtl: number;
  modalPricePerQtl: number;
  reportingDate: string; // YYYY-MM-DD
  dataSource: string;
  recordType: RecordDataType;
  estimatedDistanceKm?: number;
  notes?: string;
  cedaIds?: {
    commodityId: number;
    stateId: number;
    districtId: number;
    marketId: number;
  };
}

export interface HistoricalTrendPoint {
  date: string;
  label: string;
  modalPricePerQtl: number;
  minPricePerQtl: number;
  maxPricePerQtl: number;
  mandiName: string;
  district: string;
  recordType: RecordDataType;
}

export interface MspRecord {
  commodity: SupportedCrop;
  category: string;
  season: 'Kharif' | 'Rabi' | 'Not Applicable';
  marketingYear: string;
  mspPerQtl: number | null;
  officialSource: string;
  referenceUrl: string;
  status: 'verified' | 'unavailable';
  disclaimer: string;
}

export interface SellingOptionInput {
  id: string;
  label: string;
  sourceType: 'mandi_reference' | 'local_trader' | 'pacs_or_other';
  mandiRecordId?: string;
  quantityQtl: number;
  sellingPricePerQtl: number;
  transportationCost: number;
  loadingUnloadingCost: number;
  marketFees: number;
  otherExpenses: number;
}

export interface SellingOptionCalculated extends SellingOptionInput {
  grossRevenue: number;
  totalExpenses: number;
  netEarnings: number;
  netRealizationPerQtl: number;
  expenseSharePercent: number;
  isValid: boolean;
  validationErrors: string[];
}

export interface ComparisonSummary {
  options: SellingOptionCalculated[];
  bestOptionId: string | null;
  secondBestOptionId: string | null;
  spreadBetweenBestAndWorst: number;
  spreadBetweenBestAndSecond: number;
}

export interface SavedComparison {
  id: string;
  title: string;
  createdAt: string;
  crop: SupportedCrop;
  district: string;
  quantityQtl: number;
  bestOptionLabel: string;
  bestNetEarnings: number;
  bestNetPerQtl: number;
  options: SellingOptionCalculated[];
  notes?: string;
}

export interface CedaApiDiagnostics {
  provider: string;
  baseUrl: string;
  connected: boolean;
  hasApiKey: boolean;
  httpStatus?: number;
  message: string;
  checkedAt: string;
  resolvedBiharStateId?: number;
  resolvedCommodities?: Array<{ crop: SupportedCrop; id: number; name: string }>;
  resolvedDistrictCount?: number;
  resolvedMarketCount?: number;
  liveRecordCount?: number;
  dateRangeUsed?: { fromDate: string; toDate: string };
}

export interface MarketDatasetResponse {
  sourceMode: 'verified_api' | 'demonstration';
  liveApiConnected: boolean;
  sourceNote: string;
  latestDate: string;
  records: MandiPriceRecord[];
  trends: Record<SupportedCrop, HistoricalTrendPoint[]>;
  mspCatalog: MspRecord[];
  apiDiagnostics: CedaApiDiagnostics;
}

export interface BuyerEnquiryDemo {
  id: string;
  farmerName: string;
  district: BiharDistrict;
  crop: SupportedCrop;
  quantityQtl: number;
  expectedPricePerQtl: number;
  grade: string;
  pickupPreference: 'Farm Gate' | 'Mandi Delivery';
  createdAt: string;
}
