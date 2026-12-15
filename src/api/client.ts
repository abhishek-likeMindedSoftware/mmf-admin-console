import { type ConsoleLoginResponse, createApiClient, tokenStore } from '@mmf/shared';
import { env } from '@/config/env';
import { AuthRoutes } from './routes';

interface SessionHandlers {
  onRefreshed: (response: ConsoleLoginResponse) => void;
  onEnded: () => void;
}

// Set by the store at startup (app/store.ts), so this module never imports the store.
let handlers: SessionHandlers | null = null;

export function configureSessionHandlers(next: SessionHandlers): void {
  handlers = next;
}

/** Asks the API for a new access token with the HttpOnly refresh cookie (`mmf_rt_console`). */
async function refreshSession(): Promise<boolean> {
  try {
    const response = await apiClient.http.post<{ data: ConsoleLoginResponse | null }>(
      AuthRoutes.refresh,
      { app: 'console' },
      { skipAuthRefresh: true },
    );
    const session = response.data.data;
    if (!session) return false;
    tokenStore.set(session.accessToken);
    handlers?.onRefreshed(session);
    return true;
  } catch {
    return false;
  }
}

/** The console's one HTTP client. RTK Query uses it through `baseApi`; nothing else calls the API directly. */
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  refreshSession,
  onSessionEnded: () => handlers?.onEnded(),
});
