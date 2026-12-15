import type { Money } from '../api/types';

/** Every cost is labeled (CLAUDE.md writing rules). */
export type MoneyLabel = 'estimate' | 'sample figure';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** "$9,860". Money is whole dollars; never shows decimals. */
export function formatMoney(amount: Money): string {
  return currency.format(Math.round(amount));
}
