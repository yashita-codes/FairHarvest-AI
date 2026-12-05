import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { BIHAR_DISTRICTS, SUPPORTED_CROPS } from '../../data/biharMarketData';
import type {
  BiharDistrict,
  FarmerProfile,
  RiceGrade,
  SupportedCrop,
} from '../../types/market';

interface FarmerProfileFormProps {
  profile: FarmerProfile;
  onUpdate: (next: FarmerProfile) => void;
  compact?: boolean;
}

const RICE_GRADES: RiceGrade[] = [
  'Common',
  'Grade A',
  'Sona Masoori / Fine',
  'Katarni / Aromatic',
  'Unknown',
];

export function FarmerProfileForm({
  profile,
  onUpdate,
  compact = false,
}: FarmerProfileFormProps) {
  const [district, setDistrict] = useState<BiharDistrict>(profile.district);
  const [crop, setCrop] = useState<SupportedCrop>(profile.crop);
  const [harvestedQty, setHarvestedQty] = useState<string>(
    String(profile.harvestedQuantityQtl)
  );
  const [availableQty, setAvailableQty] = useState<string>(
    String(profile.availableForSaleQtl)
  );
  const [riceGrade, setRiceGrade] = useState<RiceGrade>(profile.riceGrade);
  const [preferredDist, setPreferredDist] = useState<string>(
    profile.preferredDistanceKm ? String(profile.preferredDistanceKm) : ''
  );
  const [error, setError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    setDistrict(profile.district);
    setCrop(profile.crop);
    setHarvestedQty(String(profile.harvestedQuantityQtl));
    setAvailableQty(String(profile.availableForSaleQtl));
    setRiceGrade(profile.riceGrade);
    setPreferredDist(profile.preferredDistanceKm ? String(profile.preferredDistanceKm) : '');
  }, [profile]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice(false);

    const harvestedNum = Number(harvestedQty);
    const availableNum = Number(availableQty);
    const distNum = preferredDist.trim() ? Number(preferredDist) : undefined;

    if (!Number.isFinite(harvestedNum) || harvestedNum <= 0 || harvestedNum > 10000) {
      setError('Harvested quantity must be between 1 and 10,000 quintals.');
      return;
    }
    if (!Number.isFinite(availableNum) || availableNum <= 0) {
      setError('Quantity available for sale must be greater than 0 quintals.');
      return;
    }
    if (availableNum > harvestedNum) {
      setError('Quantity available for sale cannot exceed total harvested quantity.');
      return;
    }
    if (distNum !== undefined && (!Number.isFinite(distNum) || distNum < 1 || distNum > 500)) {
      setError('Preferred distance must be between 1 and 500 km.');
      return;
    }

    onUpdate({
      district,
      crop,
      harvestedQuantityQtl: Math.round(harvestedNum * 100) / 100,
      availableForSaleQtl: Math.round(availableNum * 100) / 100,
      riceGrade: crop === 'Rice (Paddy)' ? riceGrade : 'Unknown',
      preferredDistanceKm: distNum ? Math.round(distNum) : undefined,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-stone-200 bg-white p-5 space-y-4"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#14532D]" />
          <h2 className="font-display text-base font-bold text-stone-900">
            Farmer Harvest &amp; Crop Profile
          </h2>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Profile applied
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-3.5 ${
          compact ? 'sm:grid-cols-2 lg:grid-cols-6' : 'sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        <div>
          <label htmlFor="fp-district" className="block text-xs font-medium text-stone-700 mb-1">
            Bihar District
          </label>
          <select
            id="fp-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value as BiharDistrict)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
          >
            {BIHAR_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="fp-crop" className="block text-xs font-medium text-stone-700 mb-1">
            Crop
          </label>
          <select
            id="fp-crop"
            value={crop}
            onChange={(e) => setCrop(e.target.value as SupportedCrop)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
          >
            {SUPPORTED_CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="fp-harvested" className="block text-xs font-medium text-stone-700 mb-1">
            Harvested Qty (Qtl)
          </label>
          <input
            id="fp-harvested"
            type="number"
            min="0.5"
            step="0.5"
            value={harvestedQty}
            onChange={(e) => setHarvestedQty(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900 focus:border-[#14532D] focus:outline-none"
            required
          />
        </div>

        <div>
          <label htmlFor="fp-available" className="block text-xs font-medium text-stone-700 mb-1">
            Available for Sale (Qtl)
          </label>
          <input
            id="fp-available"
            type="number"
            min="0.5"
            step="0.5"
            value={availableQty}
            onChange={(e) => setAvailableQty(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900 focus:border-[#14532D] focus:outline-none"
            required
          />
        </div>

        {crop === 'Rice (Paddy)' && (
          <div>
            <label htmlFor="fp-grade" className="block text-xs font-medium text-stone-700 mb-1">
              Rice / Paddy Grade
            </label>
            <select
              id="fp-grade"
              value={riceGrade}
              onChange={(e) => setRiceGrade(e.target.value as RiceGrade)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#14532D] focus:outline-none"
            >
              {RICE_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="fp-distance" className="block text-xs font-medium text-stone-700 mb-1">
            Max Distance (km, opt.)
          </label>
          <input
            id="fp-distance"
            type="number"
            min="1"
            max="500"
            placeholder="e.g. 40"
            value={preferredDist}
            onChange={(e) => setPreferredDist(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-stone-900 focus:border-[#14532D] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-stone-500">
          Updates default crop filters, MSP category matching, and calculator selling quantities.
        </p>
        <button
          type="submit"
          className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
        >
          Update Harvest Profile
        </button>
      </div>
    </form>
  );
}
