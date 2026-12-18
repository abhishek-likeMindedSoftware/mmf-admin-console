import { type ReactNode, useEffect, useRef, useState } from 'react';

/** Requests that answer quicker than this never show the overlay, so fast calls do not flash. */
const DEFAULT_SHOW_DELAY_MS = 300;
/** Once shown, the overlay stays at least this long, so it does not flicker on and off. */
const DEFAULT_MIN_VISIBLE_MS = 400;

export interface BusyOverlayProps {
  /** True while work is in progress. */
  active: boolean;
  /** The app's brand lockup, shown above the spinner (the student portal's start-up screen pattern). */
  brand?: ReactNode;
  /** Announced to screen readers while the overlay is shown. */
  label?: string;
  showDelayMs?: number;
  minVisibleMs?: number;
}

/**
 * A full-screen backdrop with the brand and a spinner while the app waits on the API. It blocks pointer input to the
 * page behind it, so nothing is clicked twice and the screen never looks frozen. The live region is always rendered,
 * so screen readers hear the label when the overlay appears.
 */
export function BusyOverlay({
  active,
  brand,
  label = 'Loading',
  showDelayMs = DEFAULT_SHOW_DELAY_MS,
  minVisibleMs = DEFAULT_MIN_VISIBLE_MS,
}: BusyOverlayProps) {
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (active === visible) return undefined;

    const delay = active ? showDelayMs : Math.max(0, minVisibleMs - (Date.now() - shownAt.current));
    const timer = window.setTimeout(() => {
      if (active) shownAt.current = Date.now();
      setVisible(active);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [active, visible, showDelayMs, minVisibleMs]);

  return (
    <>
      <div role="status" aria-live="polite" className="visually-hidden">
        {visible ? label : ''}
      </div>
      {visible && (
        <div className="mmf-busy" aria-hidden="true">
          <div className="mmf-busy-content">
            {brand}
            <span className="mmf-busy-ring" />
          </div>
        </div>
      )}
    </>
  );
}
