import type { GridView } from '@/components/grid';

/** The Audit Log grid (`DataGrid` resource, `GET /console/audit`). */
export const AUDIT_GRID_RESOURCE = 'audit';

/** The sign-in and account actions the auth services write (02-data-model.md, AuditLog). */
export const AUTH_ACTIONS = [
  'Auth.SignedIn',
  'Auth.DemoSignedIn',
  'Auth.SignedOut',
  'Auth.LockedOut',
  'Auth.RefreshTokenReused',
  'Auth.PasswordChanged',
  'Auth.PasswordReset',
] as const;

/** Every grid export writes this action, with the grid name as the field. */
export const EXPORT_ACTION = 'Grid.Exported';

export const AUDIT_VIEWS: GridView[] = [
  { key: 'all', label: 'Everything', state: {} },
  { key: 'staff', label: 'Staff changes', state: { filters: [{ field: 'actorType', op: 'in', values: ['Staff'] }] } },
  { key: 'reasons', label: 'With a reason', state: { filters: [{ field: 'reason', op: 'notnull', values: [] }] } },
  { key: 'auth', label: 'Sign-ins and accounts', state: { filters: [{ field: 'action', op: 'in', values: [...AUTH_ACTIONS] }] } },
  { key: 'exports', label: 'Exports', state: { filters: [{ field: 'action', op: 'in', values: [EXPORT_ACTION] }] } },
];

/** "Staff.Unlock" reads as "Unlock"; the full code stays on the line below it. */
export const actionName = (action: string) => action.slice(action.lastIndexOf('.') + 1) || action;
