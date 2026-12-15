import type { BuiltInRole, InstitutionRef, RoleAudience } from '@mmf/shared';
import { allPermissions, type Permission } from '@/auth/permissions';

export interface MockRole {
  key: string;
  name: string;
  description: string;
  audience: RoleAudience;
  permissions: Permission[];
  isSystem: boolean;
  isLocked: boolean;
}

const staffReaders: Permission[] = [
  'overview.view',
  'students.view',
  'students.preview',
  'deliveries.view',
  'content.view',
  'profileTemplates.view',
  'profileLibrary.view',
  'reference.view',
  'reports.view',
];

const operators: Permission[] = [
  ...staffReaders,
  'workQueue.view',
  'students.editContact',
  'students.unlock',
  'students.link',
  'offerFiles.manage',
  'deliveries.resend',
  'documentRequests.manage',
  'demo.outbox',
];

/** The built-in roles with the access plan 7.2 and 7.3 give them. Administrators can change all but Super Administrator. */
export const roleFixtures = (): MockRole[] => [
  {
    key: 'SuperAdministrator' satisfies BuiltInRole,
    name: 'Super Administrator',
    description: 'Everything, including users and roles. Cannot be changed.',
    audience: 'Staff',
    permissions: [...allPermissions],
    isSystem: true,
    isLocked: true,
  },
  {
    key: 'ProgramAdministrator' satisfies BuiltInRole,
    name: 'Program Administrator',
    description: 'Runs the program: settings, rules, content, users and every operation.',
    audience: 'Staff',
    permissions: allPermissions.filter(
      (permission) => permission !== 'roles.manage' && permission !== 'deliveries.acknowledge',
    ),
    isSystem: true,
    isLocked: false,
  },
  {
    key: 'OperationsAnalyst' satisfies BuiltInRole,
    name: 'Operations Analyst',
    description: 'Works the queue, students, offer files and deliveries.',
    audience: 'Staff',
    permissions: operators,
    isSystem: true,
    isLocked: false,
  },
  {
    key: 'ReadOnly' satisfies BuiltInRole,
    name: 'Read-only',
    description: 'Sees the program without changing anything.',
    audience: 'Staff',
    permissions: [...staffReaders, 'audit.view'],
    isSystem: true,
    isLocked: false,
  },
  {
    key: 'InstitutionUser' satisfies BuiltInRole,
    name: 'Institution User',
    description: 'A college user: sees only students who claimed a spot at their college.',
    audience: 'Institution',
    permissions: [
      'overview.view',
      'deliveries.view',
      'deliveries.acknowledge',
      'documentRequests.manage',
      'profileTemplates.view',
      'reports.view',
    ],
    isSystem: true,
    isLocked: false,
  },
];

/** A few of the 28 colleges (seed/institutions.csv), enough for the user form. */
export const institutionFixtures: InstitutionRef[] = [
  { code: 'BHCC', shortName: 'Bunker Hill CC', slug: 'bunker-hill', segment: 'CommunityCollege' },
  { code: 'BSU', shortName: 'Bridgewater State', slug: 'bridgewater-state', segment: 'StateUniversity' },
  { code: 'NECC', shortName: 'Northern Essex CC', slug: 'northern-essex', segment: 'CommunityCollege' },
  { code: 'SSU', shortName: 'Salem State', slug: 'salem-state', segment: 'StateUniversity' },
  { code: 'UMA', shortName: 'UMass Amherst', slug: 'umass-amherst', segment: 'UMass' },
  { code: 'UML', shortName: 'UMass Lowell', slug: 'umass-lowell', segment: 'UMass' },
  { code: 'WSU', shortName: 'Worcester State', slug: 'worcester-state', segment: 'StateUniversity' },
];
