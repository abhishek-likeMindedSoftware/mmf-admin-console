import type { IsoDateTime } from '../api/types';
import { isIsoDate } from '../profile/validate';

/** Every time is shown in Eastern Time with "ET" (CLAUDE.md; DHE_CONSOLE_PLAN.md section 1). */
export const EASTERN_TIME_ZONE = 'America/New_York';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const easternDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

// A date-only value is a calendar date, not an instant: format it in UTC so it never shifts a day.
const calendarDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

// Some ICU versions put a narrow no-break space before AM and PM; use a normal space.
const tidy = (text: string): string => text.replace(/\u202f/g, ' ');

function parse(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Mar 14, 2027, 11:22 AM ET". Returns an empty string for a value that is not a date. */
export function formatDateTime(value: IsoDateTime): string {
  const date = parse(value);
  return date ? `${tidy(dateTimeFormat.format(date))} ET` : '';
}

/** "Mar 14, 2027". A date-only value is shown as is; a date and time is shown as its Eastern Time date. */
export function formatDate(value: IsoDateTime): string {
  if (DATE_ONLY.test(value)) {
    const date = parse(`${value}T00:00:00Z`);
    return date ? calendarDateFormat.format(date) : '';
  }
  const date = parse(value);
  return date ? easternDateFormat.format(date) : '';
}

const isoDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: EASTERN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Eastern Time as yyyy-MM-dd: the "today" of date rules and calculations. */
export const easternToday = (now: Date = new Date()): string => isoDateFormat.format(now);

// ---------- typed dates: every date input shows and accepts mm/dd/yyyy; the value stays ISO (yyyy-mm-dd) ----------

/** What an empty date input shows. */
export const US_DATE_PLACEHOLDER = 'mm/dd/yyyy';

const US_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2009-06-02" → "06/02/2009"; anything that is not an ISO date comes back unchanged. */
export function isoToUsDate(value: string): string {
  const match = ISO_DATE.exec(value);
  return match ? `${match[2] ?? ''}/${match[3] ?? ''}/${match[1] ?? ''}` : value;
}

/** "06/02/2009" → "2009-06-02"; null when the text is not a complete, real date. */
export function usDateToIso(text: string): string | null {
  const match = US_DATE.exec(text.trim());
  if (!match) return null;
  const iso = `${match[3] ?? ''}-${match[1] ?? ''}-${match[2] ?? ''}`;
  return isIsoDate(iso) ? iso : null;
}

const digits = (text: string) => text.replace(/\D/g, '');

/**
 * Tidies what someone typed into mm/dd/yyyy as they go: the slashes appear on their own ("06022009" → "06/02/2009"),
 * and a one-digit month or day followed by a slash gets its zero ("6/2/" → "06/02/").
 */
export function formatTypedUsDate(raw: string): string {
  const parts = raw.split('/');
  let month = digits(parts[0] ?? '');
  let day = digits(parts[1] ?? '');
  let year = digits(parts.slice(2).join(''));
  if (month === '') return '';

  // A slash after one digit means the month (or day) is done: pad it. Extra digits move on to the next part.
  if (parts.length > 1 && month.length === 1) month = `0${month}`;
  if (month.length > 2) [month, day] = [month.slice(0, 2), month.slice(2) + day];
  if (parts.length > 2 && day.length === 1) day = `0${day}`;
  if (day.length > 2) [day, year] = [day.slice(0, 2), day.slice(2) + year];
  year = year.slice(0, 4);

  const hasDay = day.length > 0 || parts.length > 1;
  const hasYear = year.length > 0 || parts.length > 2;
  return `${month}${hasDay ? `/${day}` : ''}${hasYear ? `/${year}` : ''}`;
}

const easternPartsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: EASTERN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** The Eastern wall-clock date (yyyy-mm-dd) and time (HH:mm) of an instant. */
export function toEasternParts(value: IsoDateTime): { date: string; time: string } {
  const date = parse(value);
  if (!date) return { date: '', time: '' };
  const parts = Object.fromEntries(easternPartsFormat.formatToParts(date).map((part) => [part.type, part.value]));
  return { date: `${parts.year ?? ''}-${parts.month ?? ''}-${parts.day ?? ''}`, time: `${parts.hour ?? ''}:${parts.minute ?? ''}` };
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Whether text is a 24-hour time such as 09:00 or 23:59. */
export const isTime = (value: string): boolean => TIME.test(value);

/**
 * The UTC instant of an Eastern wall-clock date and time (daylight saving included), as ISO 8601; null when either
 * part is not valid.
 */
export function easternToUtc(date: string, time: string): IsoDateTime | null {
  if (!isIsoDate(date) || !isTime(time)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wall = Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  // The Eastern offset at an instant: the difference between its wall clock and UTC. Checked twice for DST changes.
  const offsetAt = (instant: number) => {
    const parts = toEasternParts(new Date(instant).toISOString());
    const [y, m, d] = parts.date.split('-').map(Number);
    const [h, mi] = parts.time.split(':').map(Number);
    return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1, h ?? 0, mi ?? 0) - instant;
  };
  let instant = wall - offsetAt(wall);
  instant = wall - offsetAt(instant);
  return new Date(instant).toISOString();
}
