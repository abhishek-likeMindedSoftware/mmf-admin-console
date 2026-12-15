import type { BuiltInRole } from '@mmf/shared';
import { matchRoutes } from 'react-router';
import { featureRoutes } from '@/app/featureRoutes';
import { roleFixtures } from '@/mocks/fixtures/roles';
import { activeNavItem, navigation, visibleNavigation } from './navigation';

// The built-in roles' default permissions, as the API seeds them.
const permissionsOf = (role: BuiltInRole) =>
  roleFixtures().find((candidate) => candidate.key === role)?.permissions ?? [];
const labels = (role: BuiltInRole, demo = true) =>
  visibleNavigation(permissionsOf(role), demo).flatMap((group) => group.items.map((item) => item.label));
const groups = (role: BuiltInRole) => visibleNavigation(permissionsOf(role), true).map((group) => group.label);

// Groups and names from the customer design; who sees what from DHE_CONSOLE_PLAN.md section 7.2.
describe('navigation by role', () => {
  it('gives the Program Administrator every group', () => {
    expect(groups('ProgramAdministrator')).toEqual([
      'Home',
      'Admissions Data',
      'Students',
      'Institutions and Exchange',
      'Configuration',
      'Reports',
      'Security',
      'Demo',
    ]);
    expect(labels('ProgramAdministrator')).toEqual(
      expect.arrayContaining(['Program Settings', 'Users', 'Roles', 'Audit Log', 'Reset Demo']),
    );
  });

  it('gives the Super Administrator every item', () => {
    expect(labels('SuperAdministrator')).toEqual(navigation.flatMap((group) => group.items.map((item) => item.label)));
  });

  it('gives the Operations Analyst operations but not settings, security or reset', () => {
    const items = labels('OperationsAnalyst');
    expect(items).toEqual(
      expect.arrayContaining([
        'Work Queue',
        'Offer Files',
        'Field Mappings',
        'Data Sources',
        'Content & Rules',
        'Outbox',
      ]),
    );
    expect(items).not.toContain('Program Settings');
    expect(items).not.toContain('Users');
    expect(items).not.toContain('Roles');
    expect(items).not.toContain('Audit Log');
    expect(items).not.toContain('Reset Demo');
  });

  it('gives Read-only reading pages only', () => {
    const items = labels('ReadOnly');
    expect(items).toEqual(
      expect.arrayContaining(['Students & Profiles', 'Offers', 'Claims', 'Deliveries', 'Audit Log', 'Institutions']),
    );
    expect(items).not.toContain('Work Queue');
    expect(items).not.toContain('Offer Files');
    expect(items).not.toContain('Data Sources');
    expect(groups('ReadOnly')).not.toContain('Demo');
  });

  it('gives the Institution User only its own pages', () => {
    expect(labels('InstitutionUser')).toEqual([
      'Overview',
      'Deliveries',
      'Document Requests',
      'Content & Rules',
      'Reports',
      'Report Builder',
      'Saved Views',
    ]);
  });

  it('hides the Demo group when demo is off', () => {
    expect(labels('ProgramAdministrator', false)).not.toContain('Outbox');
  });

  it('points every item at a route', () => {
    const routes = featureRoutes.flatMap((feature) => feature.paths.map((path) => ({ path })));
    for (const item of navigation.flatMap((group) => group.items)) {
      expect(matchRoutes(routes, item.to), item.to).not.toBeNull();
    }
  });
});

describe('the current menu item', () => {
  const all = visibleNavigation(permissionsOf('SuperAdministrator'), true);

  it.each([
    ['/', '/'],
    ['/work-queue/WQ-1042', '/work-queue'],
    ['/reference', '/reference'],
    ['/reference/institutions/abc', '/reference/institutions'],
    ['/reference/programs', '/reference'],
    ['/rules/settings', '/rules/settings'],
    ['/rules/field-policies', '/content-rules'],
    ['/content/blocks/12', '/content-rules'],
    ['/profile-questions', '/content-rules'],
  ])('%s is %s', (pathname, expected) => {
    expect(activeNavItem(all, pathname)?.to).toBe(expected);
  });

  it('is none for a page outside the menu', () => {
    expect(activeNavItem(all, '/forbidden')).toBeNull();
  });
});
