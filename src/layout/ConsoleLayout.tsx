import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { readPreference, useMediaQuery, writePreference } from '@mmf/shared';
import { useAppSelector } from '@/app/hooks';
import { selectUser } from '@/auth/sessionSlice';
import { NavDrawer } from './NavDrawer';
import { activeNavItem, visibleNavigation } from './navigation';
import { SideNav } from './SideNav';
import { MAIN_CONTENT_ID, SkipLink } from './SkipLink';
import { TopBar } from './TopBar';
import { useAttention } from './useAttention';
import { useClosedGroups } from './useClosedGroups';

const RAIL_PREFERENCE = 'mmf-console-nav-collapsed';
const SIDE_NAV_ID = 'console-side-nav';
/** At and above this width the menu is a side column (DHE_CONSOLE_PLAN.md section 5.2); below it, a drawer. */
const WIDE_SCREEN = '(min-width: 1024px)';

/**
 * The signed-in shell: skip link, top bar (`header`), role-filtered side menu (`nav`) and the page (`main`). The top
 * bar's menu button collapses the side menu to an icon rail on wide screens and opens it as a drawer on narrow ones.
 * After each navigation, focus moves to the main region so screen reader users start at the new page.
 */
export function ConsoleLayout() {
  const user = useAppSelector(selectUser);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const wide = useMediaQuery(WIDE_SCREEN, true);
  const [rail, setRail] = useState(() => readPreference(RAIL_PREFERENCE, false));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const groups = useMemo(() => (user ? visibleNavigation(user.permissions, user.demoEnabled, user.institution !== null) : []), [user]);
  const active = useMemo(() => activeNavItem(groups, location.pathname), [groups, location.pathname]);
  const { closed, toggle } = useClosedGroups(active?.group);
  const { counts } = useAttention();

  // The drawer belongs to narrow screens only.
  if (wide && drawerOpen) setDrawerOpen(false);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // The router puts the new page at the top (ScrollRestoration); focusing must not scroll it under the top bar.
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  // RequireAuth renders this layout only for a signed-in user.
  if (!user) return null;

  const onMenu = () => {
    if (!wide) {
      setDrawerOpen(true);
      return;
    }
    setRail((value) => {
      writePreference(RAIL_PREFERENCE, !value);
      return !value;
    });
  };

  const navProps = { groups, activeTo: active?.to, closedGroups: closed, onToggleGroup: toggle, counts };

  return (
    <div className={`mmf-shell ${rail ? 'is-rail' : ''}`}>
      <SkipLink />
      <TopBar
        user={user}
        onMenu={onMenu}
        menuExpanded={wide ? !rail : drawerOpen}
        menuControls={wide ? SIDE_NAV_ID : undefined}
      />
      <nav id={SIDE_NAV_ID} className="mmf-sidenav" aria-label="Console">
        <SideNav {...navProps} rail={rail} />
      </nav>
      <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <SideNav {...navProps} onNavigate={() => setDrawerOpen(false)} />
      </NavDrawer>
      <ScrollRestoration />
      <main id={MAIN_CONTENT_ID} ref={mainRef} tabIndex={-1} className="mmf-main">
        <div className="container-fluid px-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
