import type { IsoDateTime } from '../api/types';
import { formatDate, formatDateTime } from '../format/dates';

export interface DateTextProps {
  /** An ISO date and time (`2027-03-14T15:22:08Z`) or a date (`2009-06-02`). */
  value: IsoDateTime | null | undefined;
  /** `datetime` (default): "Mar 14, 2027, 11:22 AM ET"; `date`: "Mar 14, 2027". */
  format?: 'datetime' | 'date';
  /** Shown when there is no value. */
  empty?: string;
}

/** A date or time in Eastern Time, in a `<time>` element carrying the ISO value. */
export function DateText({ value, format = 'datetime', empty = 'None' }: DateTextProps) {
  if (!value) return <span className="text-secondary">{empty}</span>;
  const text = format === 'date' ? formatDate(value) : formatDateTime(value);
  return <time dateTime={value}>{text}</time>;
}
