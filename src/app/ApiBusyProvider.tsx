import { QueryStatus } from '@reduxjs/toolkit/query';
import { BusyProvider } from '@mmf/shared';
import type { ReactNode } from 'react';
import { BrandLockup } from '@/layout/BrandLockup';
import { useAppSelector } from './hooks';
import type { RootState } from './store';

const BRAND_SIZE = 52;

/**
 * Calls that run in the background or while the user types: the loader would cover the field being typed in, or flash
 * on every poll.
 */
const BACKGROUND_ENDPOINTS: ReadonlySet<string> = new Set([
  'attention',
  'studentLookup',
  'documentRequestStudents',
  'gridValues',
  'contentPreview',
]);

/**
 * True while a save or action is out, or a query is loading data it does not have yet. A refetch of data already on
 * screen (after a save, or a poll) does not count: the page stays usable while it updates.
 */
function selectApiBusy(state: RootState): boolean {
  const { queries, mutations } = state.api;

  for (const entry of Object.values(mutations)) {
    if (entry?.status === QueryStatus.pending && !BACKGROUND_ENDPOINTS.has(entry.endpointName)) return true;
  }

  for (const entry of Object.values(queries)) {
    if (
      entry?.status === QueryStatus.pending &&
      entry.data === undefined &&
      !BACKGROUND_ENDPOINTS.has(entry.endpointName)
    ) {
      return true;
    }
  }

  return false;
}

/** The console's one loader: the shared BusyProvider fed by the API calls in flight (the student portal's start-up look). */
export function ApiBusyProvider({ children }: { children: ReactNode }) {
  const busy = useAppSelector(selectApiBusy);
  return (
    <BusyProvider busy={busy} brand={<BrandLockup size={BRAND_SIZE} />}>
      {children}
    </BusyProvider>
  );
}
