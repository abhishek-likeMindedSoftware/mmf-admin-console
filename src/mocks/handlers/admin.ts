import { http } from 'msw';
import type {
  ConsoleLookupsDto,
  ConsoleUserDto,
  CreateUserRequest,
  ReasonRequest,
  RoleDto,
  SaveRoleRequest,
  TemporaryPasswordDto,
  UpdateUserRequest,
} from '@mmf/shared';
import { AdminRoutes } from '@/api/routes';
import { isPermission } from '@/auth/permissions';
import { db, saveDb } from '../db';
import { choiceCategoryFixtures, termFixtures } from '../fixtures/profiles';
import { institutionFixtures, type MockRole } from '../fixtures/roles';
import type { MockUser } from '../fixtures/staff';
import { PHONE_PATTERN, USERNAME_MAX, USERNAME_MIN } from '@/features/auth/schemas';
import { auditWriter } from '../audit';
import { gridExport, gridPage, gridValues, type MockGridDef } from '../grid';
import { api, fail, ok, permissionsOf, requirePermission, requirePolicy, simulateNetwork } from '../http';

// The API's limits (Backend ReasonRules and AuthFieldLimits).
const REASON_MIN = 10;
const REASON_MAX = 500;
const SUPER_ADMIN = 'SuperAdministrator';

const validReason = (reason: string | undefined) =>
  !!reason && reason.trim().length >= REASON_MIN && reason.trim().length <= REASON_MAX;

const roleName = (key: string) => db().roles.find((role) => role.key === key)?.name ?? key;

const toUserDto = (user: MockUser): ConsoleUserDto => ({
  id: user.userId,
  userName: user.userName,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  displayName: user.displayName,
  phoneNumber: user.phoneNumber,
  roles: user.roles.map((key) => ({ key, name: roleName(key) })),
  institution: user.institution,
  isActive: user.isActive,
  mustChangePassword: user.mustChangePassword,
  lastSignInAt: user.lastSignInAt,
});

const toRoleDto = (role: MockRole): RoleDto => ({
  ...role,
  userCount: db().users.filter((user) => user.roles.includes(role.key)).length,
});

// The API's rules (Backend AccountRules): lower-case usernames without "@", optional phone, strong password.
const USERNAME = /^[a-z0-9][a-z0-9._-]*$/;
const validUserName = (userName: string) =>
  userName.length >= USERNAME_MIN && userName.length <= USERNAME_MAX && USERNAME.test(userName);
const strongPassword = (password: string, email: string, userName: string) =>
  password.length >= 10 &&
  /[A-Za-z]/.test(password) &&
  /\d/.test(password) &&
  ![email, userName].includes(password.trim().toLowerCase());
const phoneOrNull = (phone: string | null) => (phone?.trim() ? phone.trim() : null);
const fullName = (first: string, last: string) => `${first.trim()} ${last.trim()}`.trim();

/** Names and phone, checked as the API checks them. */
function checkProfile(firstName: string, lastName: string, phoneNumber: string | null): Response | null {
  const errors: Record<string, string[]> = {};
  if (!firstName.trim()) errors.firstName = ['Enter the first name.'];
  if (!lastName.trim()) errors.lastName = ['Enter the last name.'];
  const phone = phoneOrNull(phoneNumber);
  if (phone && !PHONE_PATTERN.test(phone)) errors.phoneNumber = ['Enter a phone number like 617-555-0100.'];
  return Object.keys(errors).length > 0 ? fail(400, 'VALIDATION_FAILED', 'Check the fields.', { errors }) : null;
}

/** A readable one-time password; the real API uses a cryptographic generator. */
const temporaryPassword = () =>
  `Temp-${Math.random().toString(36).slice(2, 7)}-${Math.floor(1000 + Math.random() * 9000)}`;

/**
 * The rules the API checks on a user's roles and college: at least one role, all known; college roles and staff roles
 * never mixed; a college role needs a college and a staff user has none.
 */
function checkRoles(roles: string[], institutionCode: string | null): Response | null {
  const chosen = db().roles.filter((role) => roles.includes(role.key));
  if (roles.length === 0 || chosen.length !== roles.length) {
    return fail(400, 'VALIDATION_FAILED', 'Choose at least one role.');
  }
  const audiences = new Set(chosen.map((role) => role.audience));
  if (audiences.size > 1) return fail(409, 'USER_ROLE_CONFLICT', 'College and staff roles cannot be combined.');
  const college = audiences.has('Institution');
  if (college !== !!institutionCode) return fail(400, 'USER_INSTITUTION_REQUIRED', 'College users need a college.');
  if (institutionCode && !institutionFixtures.some((item) => item.code === institutionCode)) {
    return fail(400, 'VALIDATION_FAILED', 'Unknown college.');
  }
  return null;
}

const activeSuperAdmins = () => db().users.filter((user) => user.isActive && user.roles.includes(SUPER_ADMIN));

function checkRole(body: SaveRoleRequest, editing: MockRole | null): Response | null {
  const name = body.name.trim();
  if (!name || name.length > 60) return fail(400, 'VALIDATION_FAILED', 'Enter a role name of 60 characters or fewer.');
  if (db().roles.some((role) => role !== editing && role.name.toLowerCase() === name.toLowerCase())) {
    return fail(409, 'ROLE_NAME_TAKEN', 'There is already a role with this name.');
  }
  if (body.permissions.length === 0 || !body.permissions.every(isPermission)) {
    return fail(400, 'ROLE_PERMISSIONS_REQUIRED', 'Choose at least one permission.');
  }
  if (!validReason(body.reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
  return null;
}

const keyFor = (name: string) => {
  const base = name.replace(/[^A-Za-z0-9]+(.)?/g, (_, next: string | undefined) => (next ?? '').toUpperCase());
  const key = base.charAt(0).toUpperCase() + base.slice(1) || 'Role';
  let candidate = key;
  for (let n = 2; db().roles.some((role) => role.key === candidate); n += 1) candidate = `${key}${n}`;
  return candidate;
};

/** The Users grid (plan 8.1): `roles` is a list field, so a role filter matches anyone holding that role. */
const userGrid: MockGridDef<MockUser> = {
  name: 'users',
  key: (user) => user.userId,
  columns: {
    displayName: { get: (user) => user.displayName, type: 'text' },
    userName: { get: (user) => user.userName, type: 'text' },
    email: { get: (user) => user.email, type: 'text' },
    phoneNumber: { get: (user) => user.phoneNumber, type: 'text' },
    roles: {
      get: (user) => user.roles.map(roleName).join(', '),
      many: (user) => [...user.roles],
      label: roleName,
      type: 'enum',
    },
    'institution.code': {
      get: (user) => user.institution?.code ?? null,
      label: (code) => institutionFixtures.find((item) => item.code === code)?.shortName ?? code,
      type: 'enum',
    },
    'institution.shortName': { get: (user) => user.institution?.shortName ?? null, type: 'text' },
    isActive: {
      get: (user) => user.isActive,
      type: 'bool',
      label: (value) => (value === 'true' ? 'Active' : 'Inactive'),
    },
    mustChangePassword: { get: (user) => user.mustChangePassword, type: 'bool' },
    lastSignInAt: { get: (user) => user.lastSignInAt, type: 'date' },
  },
  searchFields: ['displayName', 'userName', 'email', 'roles'],
  defaultSort: [{ field: 'displayName', desc: false }],
};

const USER_EXPORT_HEADERS: Record<string, string> = {
  displayName: 'Name',
  userName: 'Username',
  email: 'Email',
  phoneNumber: 'Phone',
  roles: 'Roles',
  'institution.code': 'College code',
  'institution.shortName': 'College',
  isActive: 'Active',
  mustChangePassword: 'Must set a password',
  lastSignInAt: 'Last sign-in',
};

const respond = (result: unknown) => (result instanceof Response ? result : ok(result));

export const adminHandlers = [
  http.get(api(AdminRoutes.lookups), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePolicy(request, 'ConsoleUser');
    if (caller instanceof Response) return caller;
    // Institution users see only their own college.
    const institutions = caller.institution ? [caller.institution] : institutionFixtures;
    return ok({
      institutions,
      terms: termFixtures,
      choiceCategories: choiceCategoryFixtures,
      // The retired mock has no work queue (live API only); the list is empty so the type still compiles.
      assignableUsers: [],
    } satisfies ConsoleLookupsDto);
  }),

  http.get(api(AdminRoutes.users), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    return respond(gridPage(db().users, new URL(request.url), userGrid, toUserDto));
  }),

  http.get(api(`${AdminRoutes.users}/values`), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    return respond(gridValues(db().users, new URL(request.url), userGrid));
  }),

  http.get(api(`${AdminRoutes.users}/export`), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    const response = gridExport(db().users, new URL(request.url), userGrid, USER_EXPORT_HEADERS);
    if (response.ok) {
      auditWriter(caller, null)('Grid.Exported', 'Grid', 'users');
      saveDb();
    }
    return response;
  }),

  http.post(api(AdminRoutes.users), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    const body = (await request.json()) as CreateUserRequest;
    const email = body.email.trim().toLowerCase();
    const userName = body.userName.trim().toLowerCase();
    if (!email) return fail(400, 'VALIDATION_FAILED', 'Enter the email.', { errors: { email: ['Enter the email.'] } });
    const profileProblem = checkProfile(body.firstName, body.lastName, body.phoneNumber);
    if (profileProblem) return profileProblem;
    if (!validUserName(userName)) {
      return fail(400, 'VALIDATION_FAILED', 'Check the username.', {
        errors: { userName: ['Use letters, numbers, dots, hyphens or underscores, starting with a letter or number.'] },
      });
    }
    if (!strongPassword(body.password, email, userName)) {
      return fail(400, 'AUTH_WEAK_PASSWORD', 'The password is too weak.');
    }
    if (db().users.some((user) => user.email.toLowerCase() === email)) {
      return fail(409, 'USER_EMAIL_TAKEN', 'There is already a user with this email.');
    }
    if (db().users.some((user) => user.userName === userName)) {
      return fail(409, 'USER_USERNAME_TAKEN', 'There is already a user with this username.');
    }
    // Only a Super Administrator can make another one.
    if (body.roles.includes(SUPER_ADMIN) && !permissionsOf(caller).includes('roles.manage')) {
      return fail(403, 'FORBIDDEN', 'Only a Super Administrator can give that role.');
    }
    const problem = checkRoles(body.roles, body.institutionCode);
    if (problem) return problem;
    if (!validReason(body.reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');

    const user: MockUser = {
      userId: crypto.randomUUID(),
      userName,
      email,
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      displayName: fullName(body.firstName, body.lastName),
      phoneNumber: phoneOrNull(body.phoneNumber),
      roles: body.roles,
      institution: institutionFixtures.find((item) => item.code === body.institutionCode) ?? null,
      mustChangePassword: body.mustChangePassword,
      isActive: true,
      lastSignInAt: null,
      password: body.password,
      previousPasswords: [],
      personaKey: null,
    };
    db().users.push(user);
    saveDb();
    return ok(toUserDto(user), 201);
  }),

  http.put(api(AdminRoutes.userPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    const user = db().users.find((candidate) => candidate.userId === params.id);
    if (!user) return fail(404, 'NOT_FOUND', 'Not found.');
    const body = (await request.json()) as UpdateUserRequest;
    const profileProblem = checkProfile(body.firstName, body.lastName, body.phoneNumber);
    if (profileProblem) return profileProblem;

    const touchesSuperAdmin = user.roles.includes(SUPER_ADMIN) !== body.roles.includes(SUPER_ADMIN);
    if (touchesSuperAdmin && !permissionsOf(caller).includes('roles.manage')) {
      return fail(403, 'FORBIDDEN', 'Only a Super Administrator can give or take that role.');
    }
    if (user.userId === caller.userId && (!body.isActive || (touchesSuperAdmin && !body.roles.includes(SUPER_ADMIN)))) {
      return fail(
        409,
        'USER_CANNOT_CHANGE_SELF',
        'You cannot remove your own administrator role or deactivate yourself.',
      );
    }
    const problem = checkRoles(body.roles, body.institutionCode);
    if (problem) return problem;
    const losesSuperAdmin = user.roles.includes(SUPER_ADMIN) && (!body.roles.includes(SUPER_ADMIN) || !body.isActive);
    if (losesSuperAdmin && activeSuperAdmins().length <= 1) {
      return fail(409, 'USER_LAST_ADMIN', 'There must be at least one active Super Administrator.');
    }
    if (!validReason(body.reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');

    user.firstName = body.firstName.trim();
    user.lastName = body.lastName.trim();
    user.displayName = fullName(body.firstName, body.lastName);
    user.phoneNumber = phoneOrNull(body.phoneNumber);
    user.roles = body.roles;
    user.institution = institutionFixtures.find((item) => item.code === body.institutionCode) ?? null;
    user.isActive = body.isActive;
    saveDb();
    return ok(toUserDto(user));
  }),

  http.post(api(AdminRoutes.resetPasswordPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'users.manage');
    if (caller instanceof Response) return caller;
    const user = db().users.find((candidate) => candidate.userId === params.id);
    if (!user) return fail(404, 'NOT_FOUND', 'Not found.');
    const { reason } = (await request.json()) as ReasonRequest;
    if (!validReason(reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
    const password = temporaryPassword();
    user.previousPasswords = [...user.previousPasswords, user.password];
    user.password = password;
    user.mustChangePassword = true;
    saveDb();
    return ok({ user: toUserDto(user), temporaryPassword: password } satisfies TemporaryPasswordDto);
  }),

  http.get(api(AdminRoutes.roles), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, ['users.manage', 'roles.manage']);
    if (caller instanceof Response) return caller;
    return ok(db().roles.map(toRoleDto));
  }),

  http.post(api(AdminRoutes.roles), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'roles.manage');
    if (caller instanceof Response) return caller;
    const body = (await request.json()) as SaveRoleRequest;
    const problem = checkRole(body, null);
    if (problem) return problem;
    const role: MockRole = {
      key: keyFor(body.name),
      name: body.name.trim(),
      description: body.description.trim(),
      audience: body.audience,
      permissions: body.permissions.filter(isPermission),
      isSystem: false,
      isLocked: false,
    };
    db().roles.push(role);
    saveDb();
    return ok(toRoleDto(role), 201);
  }),

  http.put(api(AdminRoutes.rolePattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'roles.manage');
    if (caller instanceof Response) return caller;
    const role = db().roles.find((candidate) => candidate.key === params.key);
    if (!role) return fail(404, 'NOT_FOUND', 'Not found.');
    if (role.isLocked) return fail(409, 'ROLE_LOCKED', 'This role cannot be changed.');
    const body = (await request.json()) as SaveRoleRequest;
    const problem = checkRole(body, role);
    if (problem) return problem;
    // Built-in roles keep who they are for; users already holding a role keep it valid.
    if (body.audience !== role.audience && (role.isSystem || toRoleDto(role).userCount > 0)) {
      return fail(409, 'ROLE_AUDIENCE_LOCKED', 'Who this role is for cannot change while it is built in or in use.');
    }
    role.name = body.name.trim();
    role.description = body.description.trim();
    role.audience = body.audience;
    role.permissions = body.permissions.filter(isPermission);
    saveDb();
    return ok(toRoleDto(role));
  }),
];
