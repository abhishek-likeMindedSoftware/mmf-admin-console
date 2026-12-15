import { formatDate, formatDateTime } from './dates';
import { formatMoney } from './money';
import { humanize, initials, sasidEnding } from './text';

describe('formatting', () => {
  it('shows times in Eastern Time with ET', () => {
    expect(formatDateTime('2027-03-14T15:22:08Z')).toBe('Mar 14, 2027, 11:22 AM ET');
    // Standard time in winter: UTC-5.
    expect(formatDateTime('2027-01-10T17:05:00Z')).toBe('Jan 10, 2027, 12:05 PM ET');
  });

  it('never shifts a date-only value by a day', () => {
    expect(formatDate('2009-06-02')).toBe('Jun 2, 2009');
  });

  it('shows the Eastern date of an instant near midnight UTC', () => {
    expect(formatDate('2027-05-02T03:59:00Z')).toBe('May 1, 2027');
  });

  it('returns an empty string for a value that is not a date', () => {
    expect(formatDateTime('not a date')).toBe('');
  });

  it('shows whole dollars without decimals', () => {
    expect(formatMoney(9860)).toBe('$9,860');
    expect(formatMoney(0)).toBe('$0');
  });

  it('turns status values into sentence case', () => {
    expect(humanize('NotLinked')).toBe('Not linked');
    expect(humanize('AdditionalStepRequired')).toBe('Additional step required');
    expect(sasidEnding('5678')).toBe('SASID ending 5678');
  });

  it('takes the first and last initials for an avatar', () => {
    expect(initials('Erin Walsh')).toBe('EW');
    expect(initials('  maria de la cruz ')).toBe('MC');
    expect(initials('Dana')).toBe('D');
    expect(initials('   ')).toBe('');
  });
});
