import { Navigate, Outlet, useLocation } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import type { Access } from './permissions';
import { selectSession } from './sessionSlice';
import { useCan } from './useCan';

/** Where a guard sends the user, kept so sign-in can return them there. */
export interface ReturnState {
  from?: string;
}

/**
 * Signed-in routes. Anonymous users go to sign-in with the current path saved; a user who must change their password
 * can open nothing else until they do (DHE_CONSOLE_PLAN.md section 7.1).
 */
export function RequireAuth() {
  const { status, user } = useAppSelector(selectSession);
  const location = useLocation();

  if (status !== 'authenticated' || !user) {
    const state: ReturnState = { from: `${location.pathname}${location.search}` };
    return <Navigate to={paths.login} replace state={state} />;
  }

  if (user.mustChangePassword && location.pathname !== paths.changePassword) {
    return <Navigate to={paths.changePassword} replace />;
  }

  return <Outlet />;
}

/** Sign-in pages: a signed-in user goes back where they came from, or to the overview. */
export function PublicOnly() {
  const { status } = useAppSelector(selectSession);
  const location = useLocation();

  if (status === 'authenticated') {
    const from = (location.state as ReturnState | null)?.from;
    return <Navigate to={from && from !== paths.login ? from : paths.overview} replace />;
  }

  return <Outlet />;
}

/**
 * A page the role may use (section 7.2), or Forbidden. Demo pages do not exist outside a demo-enabled API, so they
 * show Not found there rather than admitting they exist.
 */
export function RequirePermission({ permission, demoOnly = false }: { permission: Access; demoOnly?: boolean }) {
  const user = useAppSelector(selectSession).user;
  const allowed = useCan();

  if (demoOnly && !user?.demoEnabled) return <NotFoundPage />;
  if (!allowed(permission)) return <Navigate to={paths.forbidden} replace />;
  return <Outlet />;
}
