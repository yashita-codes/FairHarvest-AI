import type {
  ComparisonSummary,
  SellingOptionCalculated,
  SellingOptionInput,
} from '../types/market';

/**
 * Deterministic financial calculations for FairHarvest AI Smart Net Earnings Engine.
 * All monetary figures are computed in Indian Rupees (INR) using exact arithmetic,
 * never delegated to AI/LLM generation.
 */
export function validateSellingOption(option: SellingOptionInput): string[] {
  const errors: string[] = [];

  if (!option.label.trim()) {
    errors.push('Option name is required.');
  }
  if (!Number.isFinite(option.quantityQtl) || option.quantityQtl <= 0) {
    errors.push('Quantity must be greater than 0 quintals.');
  }
  if (!Number.isFinite(option.sellingPricePerQtl) || option.sellingPricePerQtl <= 0) {
    errors.push('Selling price must be greater than ₹0 per quintal.');
  }
  if (!Number.isFinite(option.transportationCost) || option.transportationCost < 0) {
    errors.push('Transportation cost cannot be negative.');
  }
  if (!Number.isFinite(option.loadingUnloadingCost) || option.loadingUnloadingCost < 0) {
    errors.push('Loading/unloading charges cannot be negative.');
  }
  if (!Number.isFinite(option.marketFees) || option.marketFees < 0) {
    errors.push('Market fees cannot be negative.');
  }
  if (!Number.isFinite(option.otherExpenses) || option.otherExpenses < 0) {
    errors.push('Other expenses cannot be negative.');
  }

  return errors;
}

export function calculateSellingOption(option: SellingOptionInput): SellingOptionCalculated {
  const validationErrors = validateSellingOption(option);
  const isValid = validationErrors.length === 0;

  const qty = Math.max(0, Number(option.quantityQtl) || 0);
  const price = Math.max(0, Number(option.sellingPricePerQtl) || 0);
  const transport = Math.max(0, Number(option.transportationCost) || 0);
  const loading = Math.max(0, Number(option.loadingUnloadingCost) || 0);
  const fees = Math.max(0, Number(option.marketFees) || 0);
  const other = Math.max(0, Number(option.otherExpenses) || 0);

  const grossRevenue = roundINR(qty * price);
  const totalExpenses = roundINR(transport + loading + fees + other);
  const netEarnings = roundINR(grossRevenue - totalExpenses);
  const netRealizationPerQtl = qty > 0 ? roundINR(netEarnings / qty) : 0;
  const expenseSharePercent =
    grossRevenue > 0 ? Math.round((totalExpenses / grossRevenue) * 1000) / 10 : 0;

  return {
    ...option,
    grossRevenue,
    totalExpenses,
    netEarnings,
    netRealizationPerQtl,
    expenseSharePercent,
    isValid,
    validationErrors,
  };
}

export function compareSellingOptions(inputs: SellingOptionInput[]): ComparisonSummary {
  const limited = inputs.slice(0, 3);
  const calculated = limited.map(calculateSellingOption);
  const validOptions = calculated.filter((o) => o.isValid);

  if (validOptions.length === 0) {
    return {
      options: calculated,
      bestOptionId: null,
      secondBestOptionId: null,
      spreadBetweenBestAndWorst: 0,
      spreadBetweenBestAndSecond: 0,
    };
  }

  const sorted = [...validOptions].sort((a, b) => b.netEarnings - a.netEarnings);
  const best = sorted[0];
  const second = sorted.length > 1 ? sorted[1] : null;
  const worst = sorted[sorted.length - 1];

  return {
    options: calculated,
    bestOptionId: best.id,
    secondBestOptionId: second ? second.id : null,
    spreadBetweenBestAndWorst: roundINR(best.netEarnings - worst.netEarnings),
    spreadBetweenBestAndSecond: second ? roundINR(best.netEarnings - second.netEarnings) : 0,
  };
}

export function roundINR(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatINR(value: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}
