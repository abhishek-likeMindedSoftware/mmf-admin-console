import { useBusyIndicator } from './busyContext';

export interface BusyIndicatorProps {
  /** Announced to screen readers while the loader shows, such as "Loading the claim". */
  label?: string;
}

/**
 * Put where a part of the page waits for its data: while it is rendered the app's one loader (BusyOverlay) shows. It
 * draws nothing itself, so every page loads the same way.
 */
export function BusyIndicator({ label }: BusyIndicatorProps) {
  useBusyIndicator(true, label);
  return null;
}
