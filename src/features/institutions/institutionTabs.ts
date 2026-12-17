import type { InstitutionCountsDto } from '@mmf/shared';
import type { InstitutionTab } from '@/app/paths';
import { type GridFilter, emptyGridState, toSearchParams } from '@/components/grid';

/** The Institution detail tabs, in order. `count` reads the badge a tab shows. */
export const INSTITUTION_TABS: { value: InstitutionTab; label: string; count?: (counts: InstitutionCountsDto) => number }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'programs', label: 'Programs', count: (counts) => counts.programs },
  { value: 'claim-questions', label: 'Claim questions' },
  { value: 'offers', label: 'Offers', count: (counts) => counts.offers },
  { value: 'claims', label: 'Claims', count: (counts) => counts.claims },
  { value: 'history', label: 'History' },
];

export const isInstitutionTab = (value: string): value is InstitutionTab => INSTITUTION_TABS.some((tab) => tab.value === value);

/** A console grid page opened with filters (for example the Deliveries grid on one college's failed records). */
export const filteredGridHref = (path: string, filters: GridFilter[]) =>
  `${path}?${toSearchParams(emptyGridState({ filters })).toString()}`;
