import { type DropdownEntry, DropdownMenu } from '@mmf/shared';
import { useNavigate } from 'react-router';
import { MAX_BADGE, attentionIcons } from './attention';
import { useAttention } from './useAttention';

/**
 * The bell in the top bar: a count of everything that waits on the user, and a menu with one line for each (for
 * example "3 students sent messages you have not read") that opens the page where it is handled.
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const { items, total } = useAttention();

  const entries: DropdownEntry[] =
    items.length === 0
      ? [{ type: 'header', key: 'none', label: 'Nothing needs your attention' }]
      : [
          { type: 'header', key: 'title', label: 'Needs your attention' },
          ...items.map(
            (item): DropdownEntry => ({
              type: 'item',
              key: item.key,
              label: item.message,
              icon: attentionIcons[item.key],
              onSelect: () => void navigate(item.route),
            }),
          ),
        ];

  return (
    <DropdownMenu
      label={total > 0 ? `Notifications, ${total} waiting` : 'Notifications, none waiting'}
      toggleClassName="mmf-topbar-button mmf-bell"
      caret={false}
      toggle={
        <>
          <i className={`bi ${total > 0 ? 'bi-bell-fill' : 'bi-bell'}`} aria-hidden="true" />
          {total > 0 && (
            <span className="mmf-bell-badge" aria-hidden="true">
              {total > MAX_BADGE ? `${MAX_BADGE}+` : total}
            </span>
          )}
        </>
      }
      entries={entries}
    />
  );
}
