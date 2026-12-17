import { paths } from '@/app/paths';
import { INSTITUTION_TABS, filteredGridHref, isInstitutionTab } from './institutionTabs';

const counts = { programs: 12, directAdmissionPrograms: 9, offers: 340, claims: 38, users: 2 };

describe('Institution detail tabs and links', () => {
  it('knows its tabs and turns away anything else', () => {
    expect(INSTITUTION_TABS.map((tab) => tab.value)).toEqual(['overview', 'programs', 'claim-questions', 'offers', 'claims', 'history']);
    expect(isInstitutionTab('claim-questions')).toBe(true);
    expect(isInstitutionTab('profile')).toBe(false);
  });

  it('counts programs, offers and claims on their tabs only', () => {
    const badges = Object.fromEntries(INSTITUTION_TABS.map((tab) => [tab.value, tab.count?.(counts) ?? null]));
    expect(badges).toEqual({ overview: null, programs: 12, 'claim-questions': null, offers: 340, claims: 38, history: null });
  });

  it('builds the tab paths, leaving the overview bare', () => {
    expect(paths.institution('abc')).toBe('/reference/institutions/abc');
    expect(paths.institution('abc', 'overview')).toBe('/reference/institutions/abc');
    expect(paths.institution('abc', 'claim-questions')).toBe('/reference/institutions/abc/claim-questions');
    expect(paths.claimFormsFor('abc')).toBe('/claim-forms?college=abc');
  });

  it('opens a grid page with its filters in the URL', () => {
    const href = filteredGridHref(paths.deliveries, [
      { field: 'institution', op: 'eq', values: ['Salem State'] },
      { field: 'status', op: 'eq', values: ['Failed'] },
    ]);
    const [path, query] = href.split('?');
    expect(path).toBe('/deliveries');
    expect(new URLSearchParams(query).getAll('filter')).toEqual(['institution:eq:Salem State', 'status:eq:Failed']);
  });
});
