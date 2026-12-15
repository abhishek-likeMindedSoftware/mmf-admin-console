import { createContext, useContext, useEffect } from 'react';

export const AppNameContext = createContext<string>('');

/** Sets the browser tab title for the current page, "Work queue · DHE Console" (announced on navigation). */
export function useDocumentTitle(title: string): void {
  const appName = useContext(AppNameContext);
  useEffect(() => {
    document.title = appName ? `${title} · ${appName}` : title;
  }, [appName, title]);
}
