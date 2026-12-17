import { isAxiosError } from 'axios';
import type { ApiResponse } from './types';

/** Error codes raised by the client itself, not the API. */
export const ClientErrorCodes = {
  network: 'NETWORK_ERROR',
  unexpected: 'UNEXPECTED_ERROR',
} as const;

/** Every failed call, normalized from the API envelope (or from a network failure). */
export interface ApiError {
  status: number;
  errorCode: string | null;
  message: string;
  /** Validation messages per field (400 VALIDATION_FAILED puts them in `data.errors`). */
  fieldErrors: Record<string, string[]>;
}

interface ValidationData {
  errors?: Record<string, string[]>;
}

function isEnvelope(value: unknown): value is ApiResponse<unknown> {
  return typeof value === 'object' && value !== null && 'status' in value && 'message' in value;
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' && value !== null && 'status' in value && 'errorCode' in value && 'fieldErrors' in value
  );
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;

  if (isAxiosError(error)) {
    const body: unknown = error.response?.data;
    if (error.response && isEnvelope(body)) {
      const errors = (body.data as ValidationData | null)?.errors;
      return {
        status: error.response.status,
        errorCode: body.errorCode ?? null,
        message: body.message,
        fieldErrors: errors && typeof errors === 'object' && !Array.isArray(errors) ? errors : {},
      };
    }

    if (!error.response) {
      return { status: 0, errorCode: ClientErrorCodes.network, message: error.message, fieldErrors: {} };
    }

    return { status: error.response.status, errorCode: null, message: error.message, fieldErrors: {} };
  }

  return {
    status: 0,
    errorCode: ClientErrorCodes.unexpected,
    message: error instanceof Error ? error.message : 'Unexpected error',
    fieldErrors: {},
  };
}

/** An `ApiError` that is also an `Error`, for code that must throw (a thrown value has to be an `Error`). */
export type ThrowableApiError = Error & ApiError;

/** Normalizes any failure like `toApiError`, as a real `Error` that still carries the API fields. */
export function toThrowableApiError(error: unknown): ThrowableApiError {
  if (error instanceof Error && isApiError(error)) return error;
  const apiError = toApiError(error);
  return Object.assign(new Error(apiError.message, { cause: error }), apiError);
}
