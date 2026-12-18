/**
 * Every permission the console knows (DHE_CONSOLE_PLAN.md section 7.3), grouped and labelled for the role editor.
 * Which roles hold which permissions is data on the server (Security > Roles); the API sends the signed-in user's
 * permissions with the user. Components ask `useCan()('students.unlock')`; they never compare role names. Hiding is a
 * convenience: the API decides.
 */
export const permissionCatalog = [
  {
    group: 'Home',
    permissions: [
      { key: 'overview.view', label: 'See the overview' },
      { key: 'workQueue.view', label: 'Work the work queue and profile corrections' },
    ],
  },
  {
    group: 'Students',
    permissions: [
      { key: 'students.view', label: 'See students, offers and claims' },
      { key: 'students.editContact', label: 'Edit student contact details' },
      { key: 'students.editRecord', label: 'Edit student record details (names, schools, address)' },
      { key: 'students.unlock', label: 'Unlock student accounts' },
      { key: 'students.link', label: 'Link students to their records' },
      { key: 'students.unlink', label: 'Unlink students' },
      { key: 'students.preview', label: 'View the portal as a student' },
      { key: 'students.impersonate', label: 'Sign in to the portal as a student' },
      { key: 'claims.withdrawOnBehalf', label: 'Withdraw a claim for a student' },
      { key: 'offers.withdraw', label: 'Withdraw offers' },
      { key: 'students.manage', label: 'Add and delete students' },
      { key: 'offers.manage', label: 'Add and delete offers' },
    ],
  },
  {
    group: 'Admissions data and exchange',
    permissions: [
      { key: 'offerFiles.manage', label: 'Manage data sources, offer files and field mappings' },
      { key: 'deliveries.view', label: 'See deliveries' },
      { key: 'deliveries.resend', label: 'Resend deliveries' },
      { key: 'deliveries.acknowledge', label: 'Acknowledge deliveries for their college' },
      { key: 'documentRequests.manage', label: 'Request, accept and return documents' },
    ],
  },
  {
    group: 'Configuration',
    permissions: [
      { key: 'content.view', label: 'See content and document templates' },
      { key: 'content.edit', label: 'Edit and publish content and templates' },
      { key: 'rules.manage', label: 'Manage program settings and rules' },
      { key: 'profileTemplates.view', label: 'See profile templates' },
      { key: 'profileTemplates.edit', label: 'Edit and publish profile templates' },
      { key: 'profileLibrary.view', label: 'See the section library and question bank' },
      { key: 'reference.view', label: 'See reference data' },
      { key: 'reference.edit', label: 'Edit reference data' },
    ],
  },
  {
    group: 'Reports',
    permissions: [{ key: 'reports.view', label: 'See reports, the report builder and saved views' }],
  },
  {
    group: 'Security',
    permissions: [
      { key: 'users.manage', label: 'Add and edit users' },
      { key: 'roles.manage', label: 'Add and edit roles' },
      { key: 'audit.view', label: 'See the audit log' },
      { key: 'system.seed', label: 'Seed missing system content' },
    ],
  },
  {
    group: 'Demo',
    permissions: [
      { key: 'demo.outbox', label: 'See the demo outbox' },
      { key: 'demo.reset', label: 'Reset the demo' },
    ],
  },
] as const;

export type Permission = (typeof permissionCatalog)[number]['permissions'][number]['key'];

export const allPermissions: Permission[] = permissionCatalog.flatMap((group) =>
  group.permissions.map((permission) => permission.key),
);

const known = new Set<string>(allPermissions);
export const isPermission = (value: string): value is Permission => known.has(value);

export function can(granted: readonly string[], permission: Permission): boolean {
  return granted.includes(permission);
}

/** One permission, or a list where any one is enough (a hub page, such as Content & Rules, opens for any of its parts). */
export type Access = Permission | readonly Permission[];

export function canAccess(granted: readonly string[], access: Access): boolean {
  return typeof access === 'string' ? can(granted, access) : access.some((permission) => can(granted, permission));
}
