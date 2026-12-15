import { createContext, useCallback, useContext } from 'react';
import { ClientErrorCodes, isApiError } from '../api/errors';

export type ErrorMessageMap = Readonly<Record<string, string>>;

export const BUILT_IN_ERROR_MESSAGES: ErrorMessageMap = {
  [ClientErrorCodes.network]: 'We could not reach the server. Check your connection and try again.',
  [ClientErrorCodes.unexpected]: 'Something went wrong. Try again.',
};

const GENERIC = 'Something went wrong. Try again.';

export const ErrorMessagesContext = createContext<ErrorMessageMap>(BUILT_IN_ERROR_MESSAGES);

/**
 * Returns a function that turns any error into the sentence to show: the app's message for the error code, then the
 * API's own message for a 400-range rule failure, then a generic sentence. Never shows internals.
 */
export function useErrorMessage(): (error: unknown) => string {
  const messages = useContext(ErrorMessagesContext);
  return useCallback(
    (error: unknown) => {
      if (!isApiError(error)) return GENERIC;
      const known = error.errorCode ? messages[error.errorCode] : undefined;
      if (known) return known;
      if (error.status >= 400 && error.status < 500 && error.message) return error.message;
      return GENERIC;
    },
    [messages],
  );
}
