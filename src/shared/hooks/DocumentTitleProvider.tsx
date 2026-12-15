import { type ReactNode } from 'react';
import { AppNameContext } from './documentTitle';

/** Names the app once, so every page title reads "Work queue · DHE Console". */
export function DocumentTitleProvider({ appName, children }: { appName: string; children: ReactNode }) {
  return <AppNameContext.Provider value={appName}>{children}</AppNameContext.Provider>;
}
