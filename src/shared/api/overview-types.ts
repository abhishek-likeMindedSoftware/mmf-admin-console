// The console Overview (DHE_CONSOLE_PLAN.md section 8.2 OverviewDto, section 11 Overview). Hand-written to match the API.
import type { InstitutionRef, TermRef } from './console-types';
import type { IsoDate, Segment } from './types';

export type OverviewFunnelStage = 'Offers' | 'Linked' | 'ClaimStarted' | 'Submitted';

/**
 * The stat cards. Claims submitted counts Submitted, Delivered and Acknowledged claims; Delivered counts Delivered and Acknowledged.
 * `openWorkItems` is null for callers without the work queue (read-only staff, institution users).
 */
export interface OverviewTilesDto {
  studentsWithOffers: number;
  linked: number;
  /** Whole percent of students with offers, half up. */
  linkedPercent: number;
  claimsSubmitted: number;
  delivered: number;
  acknowledged: number;
  openWorkItems: number | null;
}

/** One row of "Actions waiting on you"; `route` is a console path with DataGrid filters. */
export interface OverviewActionDto {
  key: string;
  label: string;
  count: number;
  overdue: number;
  route: string;
}

/** `GET /console/overview?term=`: program figures for DHE staff, the college's own for an institution user. */
export interface OverviewDto {
  term: TermRef;
  /** Set for institution users. */
  institution: InstitutionRef | null;
  tiles: OverviewTilesDto;
  /** The last 30 Eastern Time dates, oldest first, today last. */
  claimsPerDay: { date: IsoDate; count: number }[];
  /** Every segment for DHE staff; one bar (the college's segment) for an institution user. */
  claimsBySegment: { segment: Segment; count: number }[];
  funnel: { stage: OverviewFunnelStage; count: number }[];
  /** Null when the caller has nothing to act on here (read-only staff). */
  actionsWaiting: OverviewActionDto[] | null;
}
