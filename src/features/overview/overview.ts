import type { ClaimStatus, LinkStatus, OverviewFunnelStage, Segment } from '@mmf/shared';
import { paths } from '@/app/paths';
import { emptyGridState, type GridFilter, toSearchParams } from '@/components/grid';
import { chipLinks } from '@/features/work-queue/workQueue';

export const FUNNEL_LABELS: Record<OverviewFunnelStage, string> = {
  Offers: 'Students with offers',
  Linked: 'Linked their record',
  ClaimStarted: 'Started a claim',
  Submitted: 'Submitted a claim',
};

export const SEGMENT_LABELS: Record<Segment, string> = {
  CommunityCollege: 'Community colleges',
  StateUniversity: 'State universities',
  UMass: 'UMass',
};

const LINKED: LinkStatus[] = ['LinkedByVerification', 'LinkedByDhe'];
const SUBMITTED: ClaimStatus[] = ['Submitted', 'Delivered', 'Acknowledged'];
const DELIVERED: ClaimStatus[] = ['Delivered', 'Acknowledged'];

const gridHref = (path: string, filters: GridFilter[]) => `${path}?${toSearchParams(emptyGridState({ filters })).toString()}`;

/** The filtered lists behind the stat cards, counted the same way as the API's figures (DHE_CONSOLE_PLAN.md section 11). */
export const tileLinks = {
  studentsWithOffers: () => gridHref(paths.students, [{ field: 'offerCount', op: 'gte', values: ['1'] }]),
  linked: () => gridHref(paths.students, [{ field: 'linkStatus', op: 'in', values: LINKED }]),
  claimsSubmitted: () => gridHref(paths.claims, [{ field: 'status', op: 'in', values: SUBMITTED }]),
  delivered: () => gridHref(paths.claims, [{ field: 'status', op: 'in', values: DELIVERED }]),
  acknowledged: () => gridHref(paths.claims, [{ field: 'status', op: 'in', values: ['Acknowledged'] }]),
  openWorkItems: () => chipLinks.open(),
};

/** A share of a whole as a whole percent, half up; 0 when the whole is 0. */
export const percentOf = (part: number, whole: number) => (whole > 0 ? Math.round((part * 100) / whole) : 0);
