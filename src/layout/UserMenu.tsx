import { Avatar, type ConsoleMeDto, type DropdownEntry, DropdownMenu } from '@mmf/shared';
import { useNavigate } from 'react-router';
import { useDemoPersonasQuery, useDemoSignInMutation, useSignOutMutation } from '@/api/authApi';
import { paths } from '@/app/paths';

/** The avatar menu: who is signed in, Change password, Sign out, and in a demo the persona switcher ("Demo view"). */
export function UserMenu({ user }: { user: ConsoleMeDto }) {
  const navigate = useNavigate();
  const [signOut] = useSignOutMutation();
  const [demoSignIn] = useDemoSignInMutation();
  const personas = useDemoPersonasQuery(undefined, { skip: !user.demoEnabled });

  const roles = user.roles.map((role) => role.name).join(', ');

  const entries: DropdownEntry[] = [
    { type: 'header', key: 'who', label: `${user.displayName} (${roles})` },
    {
      type: 'item',
      key: 'password',
      label: 'Change password',
      icon: 'bi-key',
      onSelect: () => void navigate(paths.changePassword),
    },
    { type: 'item', key: 'signout', label: 'Sign out', icon: 'bi-box-arrow-right', onSelect: () => void signOut() },
  ];

  const others = (personas.data ?? []).filter((persona) => persona.displayName !== user.displayName);
  if (others.length > 0) {
    entries.push({ type: 'divider', key: 'demo-divider' }, { type: 'header', key: 'demo', label: 'Demo view' });
    for (const persona of others) {
      entries.push({
        type: 'item',
        key: `persona-${persona.key}`,
        label: `Switch to ${persona.displayName}`,
        icon: 'bi-person-badge',
        onSelect: () => {
          void demoSignIn(persona.key)
            .unwrap()
            .then(() => navigate(paths.overview))
            .catch(() => undefined);
        },
      });
    }
  }

  return (
    <DropdownMenu
      label={`Account menu for ${user.displayName}`}
      toggleClassName="mmf-user-toggle"
      caret={false}
      toggle={
        <>
          <Avatar name={user.displayName} />
          <span className="d-none d-md-inline text-truncate">{user.displayName}</span>
          <i className="bi bi-chevron-down small" aria-hidden="true" />
        </>
      }
      entries={entries}
    />
  );
}
