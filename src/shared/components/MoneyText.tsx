import type { Money } from '../api/types';
import { formatMoney, type MoneyLabel } from '../format/money';

export interface MoneyTextProps {
  amount: Money;
  /** Every cost is labeled "estimate" or "sample figure". */
  label: MoneyLabel;
}

/** Whole dollars with their label: "$9,860 estimate". */
export function MoneyText({ amount, label }: MoneyTextProps) {
  return (
    <span>
      <span className="tabular-nums">{formatMoney(amount)}</span> <span className="text-secondary small">{label}</span>
    </span>
  );
}
