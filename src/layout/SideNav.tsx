import type { AttentionKey } from '@mmf/shared';
import { useId } from 'react';
import { Link } from 'react-router';
import { MAX_BADGE } from './attention';
import type { NavGroup } from './navigation';

export interface SideNavProps {
  groups: NavGroup[];
  /** The path of the current page's menu item (see activeNavItem). */
  activeTo: string | undefined;
  /** Groups the user has closed. Ignored in the rail, which shows every item as an icon. */
  closedGroups: readonly string[];
  onToggleGroup: (label: string) => void;
  /** What waits on the user, by badge key (see NavItem.badge); an item without a count shows no badge. */
  counts?: Partial<Record<AttentionKey, number>>;
  /** The 72px icon rail; labels stay available to screen readers and as tooltips. */
  rail?: boolean;
  onNavigate?: () => void;
}

/**
 * The grouped, role-filtered side menu (customer design; who sees what is DHE_CONSOLE_PLAN.md section 7.2). Group
 * headings are disclosure buttons; the current page has aria-current="page".
 */
export function SideNav({
  groups,
  activeTo,
  closedGroups,
  onToggleGroup,
  counts = {},
  rail = false,
  onNavigate,
}: SideNavProps) {
  const idPrefix = useId();

  return (
    <ul className="mmf-nav list-unstyled mb-0">
      {groups.map((group, index) => {
        const listId = `${idPrefix}-group-${index}`;
        const open = rail || !closedGroups.includes(group.label);
        return (
          <li key={group.label} className="mmf-nav-group">
            {rail ? (
              index > 0 && <hr className="mmf-nav-rule" aria-hidden="true" />
            ) : (
              <button
                type="button"
                className="mmf-nav-group-toggle"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => onToggleGroup(group.label)}
              >
                <i className={`bi ${open ? 'bi-chevron-down' : 'bi-chevron-right'}`} aria-hidden="true" />
                {group.label}
              </button>
            )}
            <ul id={listId} className="list-unstyled mb-0" aria-label={group.label} hidden={!open}>
              {group.items.map((item) => {
                const current = item.to === activeTo;
                const count = (item.badge && counts[item.badge]) || 0;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={`mmf-nav-link ${current ? 'active' : ''}`}
                      aria-current={current ? 'page' : undefined}
                      title={rail ? item.label : undefined}
                      onClick={onNavigate}
                    >
                      <i className={`bi ${item.icon}`} aria-hidden="true" />
                      <span className={rail ? 'visually-hidden' : 'text-truncate'}>{item.label}</span>
                      {count > 0 && (
                        <span className="mmf-nav-badge">
                          <span aria-hidden="true">{count > MAX_BADGE ? `${MAX_BADGE}+` : count}</span>
                          <span className="visually-hidden">, {count} waiting</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
