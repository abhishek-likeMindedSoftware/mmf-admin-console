import type { ConsoleMeDto } from '@mmf/shared';
import { Link } from 'react-router';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { APP_NAME, PRODUCT_NAME } from '@/config/env';
import { BrandLockup } from './BrandLockup';
import { EnvironmentBadge } from './EnvironmentBadge';
import { GlobalSearch } from './GlobalSearch';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

export interface TopBarProps {
  user: ConsoleMeDto;
  onMenu: () => void;
  /** Whether the full menu is showing: the side column on wide screens, the drawer on narrow ones. */
  menuExpanded: boolean;
  menuControls: string | undefined;
}

/**
 * The white bar across the top (customer design): menu button, product and app name, environment badge, then staff
 * search, the college for institution users, Program Settings for administrators and the account menu.
 */
export function TopBar({ user, onMenu, menuExpanded, menuControls }: TopBarProps) {
  const allowed = useCan();

  return (
    <header className="mmf-topbar">
      <button
        type="button"
        className="mmf-topbar-button"
        aria-label="Main menu"
        aria-expanded={menuExpanded}
        aria-controls={menuControls}
        onClick={onMenu}
      >
        <i className="bi bi-list" aria-hidden="true" />
      </button>
      <Link to={paths.overview} className="mmf-brand" aria-label={`${PRODUCT_NAME} ${APP_NAME} home`}>
        <BrandLockup />
      </Link>
      <EnvironmentBadge environment={user.environment} />
      <div className="mmf-topbar-end">
        {allowed('students.view') && <GlobalSearch />}
        {user.institution && (
          <span className="mmf-topbar-college d-none d-lg-inline">
            <span className="visually-hidden">College: </span>
            {user.institution.shortName}
          </span>
        )}
        <NotificationBell />
        {allowed('rules.manage') && (
          <Link
            to={paths.rules('settings')}
            className="mmf-topbar-button"
            aria-label="Program Settings"
            title="Program Settings"
          >
            <i className="bi bi-gear" aria-hidden="true" />
          </Link>
        )}
        <UserMenu user={user} />
      </div>
    </header>
  );
}
