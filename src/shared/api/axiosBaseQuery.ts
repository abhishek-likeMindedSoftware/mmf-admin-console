import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { AxiosInstance, Method } from 'axios';
import { type ApiError, toApiError } from './errors';
import type { ApiResponse } from './types';

export interface ApiRequest {
  url: string;
  method?: Method;
  body?: unknown;
  params?: Record<string, unknown> | URLSearchParams;
  /** `blob` for file downloads: the body is the file, not an envelope. */
  responseType?: 'json' | 'blob';
  skipAuthRefresh?: boolean;
}

/** RTK Query over the app's axios client. Unwraps the envelope to `data`; every failure becomes an `ApiError`. */
export function createAxiosBaseQuery(http: AxiosInstance): BaseQueryFn<ApiRequest, unknown, ApiError> {
  return async ({ url, method = 'GET', body, params, responseType = 'json', skipAuthRefresh }, { signal }) => {
    try {
      const response = await http.request<unknown>({
        url,
        method,
        data: body,
        params,
        responseType,
        signal,
        skipAuthRefresh,
      });
      const data = responseType === 'blob' ? response.data : (response.data as ApiResponse<unknown>).data;
      return { data };
    } catch (error) {
      return { error: toApiError(error) };
    }
  };
}
