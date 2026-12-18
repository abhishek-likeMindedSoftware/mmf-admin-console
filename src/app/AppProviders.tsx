import { DocumentTitleProvider, ErrorMessagesProvider, ToastProvider } from '@mmf/shared';
import { lazy, type ReactNode, Suspense } from 'react';
import { Provider } from 'react-redux';
import { consoleErrorMessages } from '@/api/errorMessages';
import { APP_NAME } from '@/config/env';
import { ApiBusyProvider } from './ApiBusyProvider';
import { SessionGate } from './SessionGate';
import type { AppStore } from './store';

// The mock control panel exists only in mock builds: the condition is static, so live builds drop it entirely.
const DevPanel = import.meta.env.VITE_API_MODE === 'mock' ? lazy(() => import('@/mocks/DevPanel')) : null;

/** Store, error messages, page titles and the session gate, around whatever router the caller gives (browser or memory). */
export function AppProviders({ store, children }: { store: AppStore; children: ReactNode }) {
  return (
    <Provider store={store}>
      <ErrorMessagesProvider messages={consoleErrorMessages}>
        <DocumentTitleProvider appName={APP_NAME}>
          <ToastProvider>
            <ApiBusyProvider>
              <SessionGate>{children}</SessionGate>
            </ApiBusyProvider>
          </ToastProvider>
          {DevPanel && (
            <Suspense fallback={null}>
              <DevPanel />
            </Suspense>
          )}
        </DocumentTitleProvider>
      </ErrorMessagesProvider>
    </Provider>
  );
}
