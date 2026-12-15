import { LoadingPlaceholder } from '@mmf/shared';
import { type ReactNode, useEffect } from 'react';
import { restoreSession, selectSession } from '@/auth/sessionSlice';
import { useAppDispatch, useAppSelector } from './hooks';

/** Holds the app until the startup refresh answers, so guards never redirect on a session that is still loading. */
export function SessionGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const { status } = useAppSelector(selectSession);

  useEffect(() => {
    // Only while unknown (on start): later sessions begin and end through sign-in, sign-out and the HTTP client.
    if (status === 'unknown') void dispatch(restoreSession());
  }, [dispatch, status]);

  if (status === 'unknown') {
    return (
      <div className="mmf-auth">
        <div className="mmf-auth-main">
          <LoadingPlaceholder label="Starting the DHE Console" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
