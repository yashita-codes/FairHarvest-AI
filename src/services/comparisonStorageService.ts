import type {
  BuyerEnquiryDemo,
  FarmerProfile,
  MandiPriceRecord,
  SavedComparison,
} from '../types/market';

const SAVED_COMPARISONS_KEY = 'fairharvest_saved_comparisons_v1';
const USER_OFFERS_KEY = 'fairharvest_user_offers_v1';
const FARMER_PROFILE_KEY = 'fairharvest_farmer_profile_v1';
const BUYER_ENQUIRIES_KEY = 'fairharvest_buyer_enquiries_demo_v1';

export const DEFAULT_FARMER_PROFILE: FarmerProfile = {
  district: 'Patna',
  crop: 'Rice (Paddy)',
  harvestedQuantityQtl: 45,
  riceGrade: 'Common',
  availableForSaleQtl: 35,
  preferredDistanceKm: 40,
};

export function loadFarmerProfile(): FarmerProfile {
  try {
    const raw = window.localStorage.getItem(FARMER_PROFILE_KEY);
    if (!raw) return DEFAULT_FARMER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<FarmerProfile>;
    return {
      ...DEFAULT_FARMER_PROFILE,
      ...parsed,
    };
  } catch {
    return DEFAULT_FARMER_PROFILE;
  }
}

export function saveFarmerProfile(profile: FarmerProfile): void {
  try {
    window.localStorage.setItem(FARMER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSavedComparisons(): SavedComparison[] {
  try {
    const raw = window.localStorage.getItem(SAVED_COMPARISONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedComparison[]) : [];
  } catch {
    return [];
  }
}

export function saveComparisonRecord(record: SavedComparison): SavedComparison[] {
  const existing = loadSavedComparisons();
  const updated = [record, ...existing.filter((item) => item.id !== record.id)];
  try {
    window.localStorage.setItem(SAVED_COMPARISONS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteComparisonRecord(id: string): SavedComparison[] {
  const existing = loadSavedComparisons();
  const updated = existing.filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(SAVED_COMPARISONS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function loadUserOffers(): MandiPriceRecord[] {
  try {
    const raw = window.localStorage.getItem(USER_OFFERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MandiPriceRecord[]) : [];
  } catch {
    return [];
  }
}

export function addUserOffer(offer: MandiPriceRecord): MandiPriceRecord[] {
  const existing = loadUserOffers();
  const updated = [offer, ...existing];
  try {
    window.localStorage.setItem(USER_OFFERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function removeUserOffer(id: string): MandiPriceRecord[] {
  const existing = loadUserOffers();
  const updated = existing.filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(USER_OFFERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function loadBuyerEnquiries(): BuyerEnquiryDemo[] {
  try {
    const raw = window.localStorage.getItem(BUYER_ENQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BuyerEnquiryDemo[]) : [];
  } catch {
    return [];
  }
}

export function addBuyerEnquiry(enquiry: BuyerEnquiryDemo): BuyerEnquiryDemo[] {
  const existing = loadBuyerEnquiries();
  const updated = [enquiry, ...existing];
  try {
    window.localStorage.setItem(BUYER_ENQUIRIES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}
