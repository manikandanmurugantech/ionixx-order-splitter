import { allocateCents, fromCents, toCents, truncateToDecimals } from './money';
import { Holding, OrderLine } from './types';

export interface SplitOptions {
  shareDecimalPlaces: number;
  defaultStockPrice: number;
}

/**
 * Pure function: splits a total amount across a model portfolio and computes share quantities.
 * Assumes the input has already been validated (weights sum to 100, prices are positive).
 */
export function splitOrder(
  holdings: Holding[],
  amount: number,
  options: SplitOptions,
): OrderLine[] {
  const totalCents = toCents(amount);
  const cents = allocateCents(
    totalCents,
    holdings.map((h) => h.weight),
  );

  return holdings.map((holding, index) => {
    const hasPartnerPrice = holding.price !== undefined;
    const price = hasPartnerPrice ? (holding.price as number) : options.defaultStockPrice;
    const lineAmount = fromCents(cents[index]);
    const quantity = truncateToDecimals(lineAmount / price, options.shareDecimalPlaces);

    return {
      symbol: holding.symbol,
      weight: holding.weight,
      amount: lineAmount,
      price,
      priceSource: hasPartnerPrice ? 'partner' : 'default',
      quantity,
    };
  });
}
