import type { ConsolePersonaDto, ConsoleRole, InstitutionRef } from '@mmf/shared';

/** Mock-only password for every fixture account (DHE_CONSOLE_PLAN.md section 9.3). Not a real credential. */
export const MOCK_PASSWORD = 'Demo!2027';

export const SALEM_STATE: InstitutionRef = {
  code: 'SSU',
  shortName: 'Salem State',
  slug: 'salem-state',
  segment: 'StateUniversity',
};

export interface MockUser {
  userId: string;
  /** Lower case; sign-in accepts it or the email. */
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string | null;
  roles: ConsoleRole[];
  institution: InstitutionRef | null;
  mustChangePassword: boolean;
  isActive: boolean;
  lastSignInAt: string | null;
  password: string;
  /** Passwords used before, for AUTH_PASSWORD_REUSED. */
  previousPasswords: string[];
  personaKey: ConsolePersonaDto['key'] | null;
}

/** A fixture account: the username is the part of the email before the @, as in the API seed. */
const user = (
  userId: string,
  email: string,
  displayName: string,
  role: ConsoleRole,
  personaKey: MockUser['personaKey'],
  extra: Partial<MockUser> = {},
): MockUser => ({
  userId,
  userName: email.slice(0, email.indexOf('@')),
  email,
  firstName: displayName.split(' ')[0] ?? displayName,
  lastName: displayName.split(' ').slice(1).join(' '),
  displayName,
  phoneNumber: null,
  roles: [role],
  institution: null,
  mustChangePassword: false,
  isActive: true,
  lastSignInAt: null,
  password: MOCK_PASSWORD,
  previousPasswords: [],
  personaKey,
  ...extra,
});

/** The Super Admin, the console personas (section 10.1) and the account that must change its password. */
export const staffFixtures = (): MockUser[] => [
  user(
    '11111111-0000-4000-8000-000000000000',
    'superadmin@example.org',
    'Super Admin',
    'SuperAdministrator',
    'superadmin',
  ),
  user('11111111-0000-4000-8000-000000000001', 'erin.walsh@example.org', 'Erin Walsh', 'ProgramAdministrator', 'erin'),
  user('11111111-0000-4000-8000-000000000002', 'luis.ortega@example.org', 'Luis Ortega', 'OperationsAnalyst', 'luis'),
  user('11111111-0000-4000-8000-000000000003', 'dana.kim@example.org', 'Dana Kim', 'InstitutionUser', 'dana', {
    institution: SALEM_STATE,
  }),
  user('11111111-0000-4000-8000-000000000004', 'readonly.demo@example.org', 'Read-only demo', 'ReadOnly', 'readonly'),
  user('11111111-0000-4000-8000-000000000005', 'new.analyst@example.org', 'New Analyst', 'OperationsAnalyst', null, {
    mustChangePassword: true,
  }),
];

export const personaFixtures: ConsolePersonaDto[] = [
  {
    key: 'superadmin',
    displayName: 'Super Admin',
    description: 'Super Administrator: everything, including users and roles',
    role: 'SuperAdministrator',
  },
  { key: 'erin', displayName: 'Erin Walsh', description: 'DHE Program Administrator', role: 'ProgramAdministrator' },
  { key: 'luis', displayName: 'Luis Ortega', description: 'DHE Operations Analyst', role: 'OperationsAnalyst' },
  {
    key: 'dana',
    displayName: 'Dana Kim',
    description: 'Institution user at Salem State University',
    role: 'InstitutionUser',
  },
  { key: 'readonly', displayName: 'Read-only demo', description: 'DHE staff with read-only access', role: 'ReadOnly' },
];
