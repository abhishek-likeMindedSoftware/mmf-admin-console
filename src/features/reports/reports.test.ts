import type { ReportResultDto } from '@mmf/shared';
import { cellText, chartBars, chartScale, paramsFrom, share, topBars, totalCells, withParam } from './reports';

const report: ReportResultDto = {
  code: 'offers-by-institution',
  name: 'Offers by Institution',
  generatedAt: '2026-12-16T15:00:00Z',
  filters: [],
  appliedFilters: { term: 'FA2027' },
  chart: {
    type: 'stackedBar',
    xKey: 'institution',
    series: [
      { key: 'available', label: 'Available' },
      { key: 'claimed', label: 'Claimed' },
    ],
  },
  columns: [
    { key: 'institution', label: 'College', type: 'text' },
    { key: 'segment', label: 'Segment', type: 'text' },
    { key: 'available', label: 'Available', type: 'number' },
    { key: 'claimed', label: 'Claimed', type: 'number' },
    { key: 'claimedPercent', label: 'Claimed %', type: 'percent' },
  ],
  rows: [
    { institution: 'Salem State', segment: 'State university', available: 1200, claimed: 30, claimedPercent: 2 },
    { institution: 'Bunker Hill', segment: 'Community college', available: 40, claimed: null, claimedPercent: 0 },
  ],
  totals: { available: 1240, claimed: 30, claimedPercent: 2 },
};

describe('reports', () => {
  it('reads the filters from the URL and leaves blanks out', () => {
    const search = new URLSearchParams('term=FA2027&from=&institution=%20SSU%20&page=2');
    expect(paramsFrom(search)).toEqual({ term: 'FA2027', institution: 'SSU' });
    expect(withParam(search, 'term', '').has('term')).toBe(false);
    expect(withParam(search, 'segment', 'UMass').get('segment')).toBe('UMass');
  });

  it('formats cells by column type', () => {
    expect(cellText({ key: 'n', label: 'N', type: 'number' }, 1200)).toBe('1,200');
    expect(cellText({ key: 'p', label: 'P', type: 'percent' }, 45)).toBe('45%');
    expect(cellText({ key: 'd', label: 'D', type: 'date' }, '2027-03-14')).toBe('Mar 14, 2027');
    expect(cellText({ key: 't', label: 'T', type: 'dateTime' }, '2027-03-14T15:22:08Z')).toBe('Mar 14, 2027, 11:22 AM ET');
    expect(cellText({ key: 'x', label: 'X', type: 'text' }, null)).toBe('');
  });

  it('builds the totals row with a label under the first column', () => {
    expect(totalCells(report)).toEqual(['Total', '', '1,240', '30', '2%']);
    expect(totalCells({ ...report, totals: null })).toEqual([]);
  });

  it('builds the chart bars and their shared scale', () => {
    const bars = chartBars(report);
    expect(bars).toEqual([
      { label: 'Salem State', values: [1200, 30], total: 1230 },
      { label: 'Bunker Hill', values: [40, 0], total: 40 },
    ]);
    expect(chartScale(bars, true)).toBe(1230);
    expect(chartScale(bars, false)).toBe(1200);
    expect(chartScale([], true)).toBe(1);
    expect(share(1, 3)).toBe('33.3%');
    expect(chartBars({ ...report, chart: null })).toEqual([]);
  });
});

describe('topBars', () => {
  it('keeps every bar under the limit and the largest ones over it', () => {
    const bars = [1, 5, 3].map((total) => ({ label: String(total), values: [total], total }));
    expect(topBars(bars, 3)).toBe(bars);
    expect(topBars(bars, 2).map((bar) => bar.total)).toEqual([5, 3]);
  });
});

describe('money cells', () => {
  it('shows whole dollars', () => {
    expect(cellText({ key: 'm', label: 'M', type: 'money' }, 12345.6)).toBe('$12,346');
  });
});
