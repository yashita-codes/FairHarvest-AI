import type {
  FarmerProfile,
  MandiPriceRecord,
  MspRecord,
  SellingOptionCalculated,
} from '../types/market';

export interface AdvisorQueryPayload {
  question: string;
  farmerProfile: FarmerProfile;
  activeMandiRecords: MandiPriceRecord[];
  calculatedOptions: SellingOptionCalculated[];
  mspRecords: MspRecord[];
  dataSourceMode: 'verified_api' | 'demonstration';
}

export async function askFairHarvestAdvisor(
  payload: AdvisorQueryPayload
): Promise<string> {
  const response = await fetch('/api/advisor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as { answer?: string; error?: string };
  if (!response.ok || !data.answer) {
    throw new Error(
      data.error || 'FairHarvest Advisor could not process this question right now.'
    );
  }
  return data.answer;
}
