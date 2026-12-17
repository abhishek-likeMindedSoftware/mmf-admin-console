import type { AttentionKey } from '@mmf/shared';
import { paths } from '@/app/paths';
import { type Access, canAccess } from '@/auth/permissions';
import { contentRulesHub, hubAccess } from '@/features/hubs/hubs';

export interface NavItem {
  label: string;
  to: string;
  /** A Bootstrap Icons class. */
  icon: string;
  permission: Access;
  demoOnly?: boolean;
  /** Part of the short menu a college user sees. A college user sees only these, whatever else their role allows. */
  college?: boolean;
  /** Other path prefixes that belong to this item, so it stays current on the pages it leads to. */
  alsoActiveFor?: readonly string[];
  /** The attention count shown as a badge on this item (what waits on the user, from `GET /console/attention`). */
  badge?: AttentionKey;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * The side menu, grouped and named as in the customer design. Who sees what is DHE_CONSOLE_PLAN.md section 7.2: each
 * item carries the permission of the page it opens, so a role only sees the groups and items it can use.
 */
export const navigation: NavGroup[] = [
  {
    label: 'Home',
    items: [
      { label: 'Overview', to: paths.overview, icon: 'bi-grid-1x2', permission: 'overview.view', college: true },
      { label: 'Work Queue', to: paths.workQueue, icon: 'bi-inbox', permission: 'workQueue.view', badge: 'workQueue' },
    ],
  },
  {
    label: 'Admissions Data',
    items: [
      { label: 'Data Sources', to: paths.dataSources, icon: 'bi-database', permission: 'offerFiles.manage' },
      { label: 'Offer Files', to: paths.offerFiles, icon: 'bi-file-earmark-text', permission: 'offerFiles.manage' },
      {
        label: 'Field Mappings',
        to: paths.fieldMappings,
        icon: 'bi-arrow-left-right',
        permission: 'offerFiles.manage',
      },
      { label: 'Offers', to: paths.offers, icon: 'bi-envelope-paper', permission: 'students.view' },
      { label: 'Claims', to: paths.claims, icon: 'bi-patch-check', permission: 'deliveries.view' },
    ],
  },
  {
    label: 'Students',
    items: [
      { label: 'Students & Profiles', to: paths.students, icon: 'bi-person-lines-fill', permission: 'students.view' },
      { label: 'Messages', to: paths.messages, icon: 'bi-chat-dots', permission: 'deliveries.view', badge: 'messages' },
      {
        label: 'Profile Corrections',
        to: paths.corrections,
        icon: 'bi-pencil-square',
        permission: 'workQueue.view',
        badge: 'corrections',
      },
    ],
  },
  {
    label: 'Institutions and Exchange',
    items: [
      { label: 'Institutions', to: paths.reference('institutions'), icon: 'bi-bank', permission: 'reference.view' },
      { label: 'Deliveries', to: paths.deliveries, icon: 'bi-send', permission: 'deliveries.view', badge: 'deliveries', college: true },
      {
        label: 'Document Requests',
        to: paths.documentRequests,
        icon: 'bi-file-earmark-arrow-up',
        permission: 'documentRequests.manage',
        badge: 'documentRequests',
        college: true,
      },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { label: 'Reference Data', to: paths.referenceData, icon: 'bi-table', permission: 'reference.view' },
      {
        label: 'Content & Rules',
        to: paths.contentRules,
        icon: 'bi-sliders',
        permission: hubAccess(contentRulesHub),
        alsoActiveFor: [
          '/content',
          '/rules',
          paths.documentTemplates,
          paths.profileTemplates,
          paths.profileSections,
          paths.profileQuestions,
        ],
      },
      { label: 'Our Claim Questions', to: paths.claimForms, icon: 'bi-ui-checks', permission: 'profileTemplates.view', college: true },
      { label: 'Program Settings', to: paths.rules('settings'), icon: 'bi-gear', permission: 'rules.manage' },
    ],
  },
  {
    label: 'Reports',
    items: [
      { label: 'Reports', to: paths.reports, icon: 'bi-bar-chart-line', permission: 'reports.view', college: true },
      { label: 'Report Builder', to: paths.reportBuilder, icon: 'bi-tools', permission: 'reports.view' },
      { label: 'Saved Views', to: paths.savedViews, icon: 'bi-bookmark', permission: 'reports.view' },
    ],
  },
  {
    label: 'Security',
    items: [
      { label: 'Users', to: paths.users, icon: 'bi-people', permission: 'users.manage' },
      { label: 'Roles', to: paths.roles, icon: 'bi-shield-lock', permission: ['users.manage', 'roles.manage'] },
      { label: 'Audit Log', to: paths.audit, icon: 'bi-journal-text', permission: 'audit.view' },
    ],
  },
  {
    label: 'Demo',
    items: [
      { label: 'Outbox', to: paths.demoOutbox, icon: 'bi-mailbox', permission: 'demo.outbox', demoOnly: true },
      {
        label: 'Reset Demo',
        to: paths.demoReset,
        icon: 'bi-arrow-counterclockwise',
        permission: 'demo.reset',
        demoOnly: true,
      },
    ],
  },
];

/** The groups and items this user can use; empty groups are dropped. A college user gets the short college menu. */
export function visibleNavigation(granted: readonly string[], demoEnabled: boolean, collegeUser = false): NavGroup[] {
  return navigation
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => canAccess(granted, item.permission) && (!item.demoOnly || demoEnabled) && (!collegeUser || item.college),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

/** How much of `pathname` the prefix covers: its length when it is the path or a parent of it, otherwise -1. */
function prefixLength(pathname: string, prefix: string): number {
  if (prefix === '/') return pathname === '/' ? 1 : -1;
  return pathname === prefix || pathname.startsWith(`${prefix}/`) ? prefix.length : -1;
}

export interface ActiveNavItem {
  group: string;
  to: string;
}

/**
 * The one menu item for the current page: the item whose path (or `alsoActiveFor` prefix) covers the most of it. So
 * `/reference/institutions` is Institutions, not Reference Data, and `/rules/settings` is Program Settings, not
 * Content & Rules.
 */
export function activeNavItem(groups: readonly NavGroup[], pathname: string): ActiveNavItem | null {
  let best: (ActiveNavItem & { length: number }) | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      const length = Math.max(...[item.to, ...(item.alsoActiveFor ?? [])].map((p) => prefixLength(pathname, p)));
      if (length > 0 && (!best || length > best.length)) best = { group: group.label, to: item.to, length };
    }
  }
  return best && { group: best.group, to: best.to };
}
