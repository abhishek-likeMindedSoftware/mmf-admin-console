import { useCallback, useState } from 'react';
import { readPreference, writePreference } from '@mmf/shared';

const CLOSED_GROUPS_PREFERENCE = 'mmf-console-nav-closed-groups';

const readClosed = (): string[] => {
  const value = readPreference<unknown>(CLOSED_GROUPS_PREFERENCE, []);
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
};

/**
 * Which side menu groups the user has closed, remembered per browser. Going to a page in a closed group opens that
 * group, so the current page is always visible in the menu.
 */
export function useClosedGroups(activeGroup: string | undefined) {
  const [closed, setClosed] = useState<string[]>(readClosed);
  const [seenActive, setSeenActive] = useState(activeGroup);

  // Adjusting state while rendering (not in an effect) avoids a frame with the current page hidden.
  if (activeGroup !== seenActive) {
    setSeenActive(activeGroup);
    if (activeGroup && closed.includes(activeGroup)) setClosed(closed.filter((label) => label !== activeGroup));
  }

  const toggle = useCallback((label: string) => {
    setClosed((current) => {
      const next = current.includes(label) ? current.filter((item) => item !== label) : [...current, label];
      writePreference(CLOSED_GROUPS_PREFERENCE, next);
      return next;
    });
  }, []);

  return { closed, toggle };
}
