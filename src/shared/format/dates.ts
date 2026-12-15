import type { IsoDateTime } from '../api/types';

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
