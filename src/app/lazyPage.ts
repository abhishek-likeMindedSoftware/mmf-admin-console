import type { ComponentType } from 'react';

/**
 * A route's `lazy` for a page module with a named export: `lazyPage(() => import('./X'), (m) => m.XPage)`. Pages load
 * on demand, so the first download is the shell only.
 */
export const lazyPage =
  <TModule>(load: () => Promise<TModule>, pick: (module: TModule) => ComponentType) =>
  async () => ({ Component: pick(await load()) });
