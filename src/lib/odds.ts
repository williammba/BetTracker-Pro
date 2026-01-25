/**
 * Convert European (decimal) odds to American odds
 */
export function euToUs(euOdds: number): number {
  if (euOdds >= 2.0) {
    return Math.round((euOdds - 1) * 100);
  } else {
    return Math.round(-100 / (euOdds - 1));
  }
}

/**
 * Convert American odds to European (decimal) odds
 */
export function usToEu(usOdds: number): number {
  if (usOdds > 0) {
    return Number(((usOdds / 100) + 1).toFixed(4));
  } else {
    return Number(((-100 / usOdds) + 1).toFixed(4));
  }
}

/**
 * Calculate implied probability from European odds
 */
export function euToProb(euOdds: number): number {
  return 1 / euOdds;
}

/**
 * Format odds based on preference
 */
export function formatOdds(euOdds: number, format: 'EU' | 'US' = 'EU'): string {
  if (format === 'US') {
    const usOdds = euToUs(euOdds);
    return usOdds > 0 ? `+${usOdds}` : `${usOdds}`;
  }
  return euOdds.toFixed(2);
}

/**
 * Calculate profit for a winning bet
 */
export function calculateProfit(units: number, odds: number): number {
  return units * (odds - 1);
}

/**
 * Calculate CLV (Closing Line Value) percentage
 */
export function calculateCLV(oddsTaken: number, oddsClose: number): number {
  const probTaken = euToProb(oddsTaken);
  const probClose = euToProb(oddsClose);
  return ((probClose - probTaken) / probTaken) * 100;
}

/**
 * Format currency
 */
export function formatCurrency(amount: number, currency: string = 'EUR'): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format percentage
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}

/**
 * Format units/amount with sign and currency symbol
 */
export function formatUnits(amount: number, currency: string = 'EUR'): string {
  const currencySymbols: Record<string, string> = {
    'EUR': '€',
    'USD': '$',
    'GBP': '£',
    'CAD': 'C$',
    'CHF': 'CHF',
    'XAF': 'FCFA',
    'XOF': 'FCFA',
  };
  const symbol = currencySymbols[currency] || currency;
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toFixed(2)} ${symbol}`;
}
