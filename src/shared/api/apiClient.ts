import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { tokenStore } from '../auth/tokenStore';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Sign-in, refresh and other public auth calls: a 401 is an answer, not an expired session. */
    skipAuthRefresh?: boolean;
  }
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
  /** The access token the request was sent with (null when there was none). */
  _sentToken?: string | null;
}

export interface ApiClientOptions {
  baseUrl: string;
  /** Gets a new access token from the refresh cookie; resolves true when the session continues. */
  refreshSession: () => Promise<boolean>;
  /** Called when a 401 cannot be fixed by a refresh: the session is over. */
  onSessionEnded: () => void;
  timeoutMs?: number;
}

export interface ApiClient {
  http: AxiosInstance;
  /** One refresh at a time: concurrent callers share the same attempt (rotating the cookie twice would fail). */
  refreshOnce: () => Promise<boolean>;
}

const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * The single axios instance an app uses (the axcces-hub `axiosConfig` pattern): bearer token from memory, the refresh
 * cookie sent with credentials, and one refresh then one retry on a 401 before the session ends.
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const http = axios.create({
    baseURL: options.baseUrl,
    timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    withCredentials: true,
    headers: { Accept: 'application/json' },
    // Repeated keys without brackets: filter=a&filter=b (DHE_CONSOLE_PLAN.md section 8.1, grid queries).
    paramsSerializer: { indexes: null },
  });

  let pending: Promise<boolean> | null = null;
  const refreshOnce = (): Promise<boolean> => {
    pending ??= options
      .refreshSession()
      .catch(() => false)
      .finally(() => {
        pending = null;
      });
    return pending;
  };

  http.interceptors.request.use((config: RetriableConfig) => {
    const token = tokenStore.get();
    config._sentToken = token;
    if (token) config.headers.set('Authorization', `Bearer ${token}`);
    else config.headers.delete('Authorization');
    return config;
  });

  http.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    if (error.response?.status !== 401 || !config || config.skipAuthRefresh || config._retried) {
      throw error;
    }

    config._retried = true;

    // The token changed while the request was out (a refresh or a new sign-in finished): retry with the new one rather
    // than refreshing again or ending the session the user has just started.
    const current = tokenStore.get();
    if (current && current !== config._sentToken) return http.request(config);

    if (await refreshOnce()) return http.request(config);

    options.onSessionEnded();
    throw error;
  });

  return { http, refreshOnce };
}
