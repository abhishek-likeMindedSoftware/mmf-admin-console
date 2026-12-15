import { type ReactNode, useMemo } from 'react';
import { BUILT_IN_ERROR_MESSAGES, type ErrorMessageMap, ErrorMessagesContext } from './errorMessages';

/** Supplies the app's error code to message map (the console uses DHE_CONSOLE_PLAN.md section 8.5). */
export function ErrorMessagesProvider({ messages, children }: { messages: ErrorMessageMap; children: ReactNode }) {
  const value = useMemo(() => ({ ...BUILT_IN_ERROR_MESSAGES, ...messages }), [messages]);
  return <ErrorMessagesContext.Provider value={value}>{children}</ErrorMessagesContext.Provider>;
}
