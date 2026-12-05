import type {
  MandiPriceRecord,
  MarketDatasetResponse,
  RecordDataType,
  SupportedCrop,
} from '../types/market';

export interface MarketFilterParams {
  crop?: SupportedCrop | 'All';
  district?: string;
  recordType?: RecordDataType | 'All';
  searchQuery?: string;
  sortBy?: 'modal_desc' | 'modal_asc' | 'date_desc' | 'distance_asc';
}

export async function fetchMarketDataset(
  forceRefresh = false
): Promise<MarketDatasetResponse> {
  const url = forceRefresh ? '/api/market-prices?refresh=1' : '/api/market-prices';
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Unable to load market intelligence dataset.');
  }
  return (await response.json()) as MarketDatasetResponse;
}

export function filterAndSortMandiRecords(
  records: MandiPriceRecord[],
  params: MarketFilterParams
): MandiPriceRecord[] {
  const query = (params.searchQuery || '').trim().toLowerCase();

  const filtered = records.filter((rec) => {
    if (params.crop && params.crop !== 'All' && rec.commodity !== params.crop) {
      return false;
    }
    if (params.district && params.district !== 'All' && rec.district !== params.district) {
      return false;
    }
    if (params.recordType && params.recordType !== 'All' && rec.recordType !== params.recordType) {
      return false;
    }
    if (query) {
      const hay = `${rec.mandiName} ${rec.district} ${rec.commodity} ${rec.variety} ${rec.dataSource}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  switch (params.sortBy) {
    case 'modal_asc':
      sorted.sort((a, b) => a.modalPricePerQtl - b.modalPricePerQtl);
      break;
    case 'date_desc':
      sorted.sort((a, b) => b.reportingDate.localeCompare(a.reportingDate));
      break;
    case 'distance_asc':
      sorted.sort(
        (a, b) => (a.estimatedDistanceKm ?? 999) - (b.estimatedDistanceKm ?? 999)
      );
      break;
    case 'modal_desc':
    default:
      sorted.sort((a, b) => b.modalPricePerQtl - a.modalPricePerQtl);
      break;
  }

  return sorted;
}

export function getRecordTypeLabel(type: RecordDataType): string {
  switch (type) {
    case 'verified_official':
      return 'Verified Official Record';
    case 'user_offer':
      return 'User-Entered Offer';
    case 'demonstration':
    default:
      return 'Demonstration Sample';
  }
}
