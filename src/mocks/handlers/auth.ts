import { http } from 'msw';
import type {
  ChangePasswordRequest,
  ConsoleLoginResponse,
  ConsoleMeDto,
  ForgotPasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
} from '@mmf/shared';
import { AuthRoutes } from '@/api/routes';
import { paths } from '@/app/paths';
import { env } from '@/config/env';
import { db, saveDb } from '../db';
import { type MockUser, personaFixtures } from '../fixtures/staff';
import { api, fail, ok, permissionsOf, requirePolicy, simulateNetwork } from '../http';
import { mockSession, tokenFor } from '../session';

// The API's rules (Backend AuthSettings and AccountRules), small enough to mirror here.
const MAX_FAILED_SIGN_INS = 5;
const LOCKOUT_MS = 15 * 60_000;
const ACCESS_TOKEN_MS = 30 * 60_000;
const RESET_TOKEN_MS = 60 * 60_000;
const strongPassword = (password: string, user: MockUser) =>
  password.length >= 10 &&
  /[A-Za-z]/.test(password) &&
  /\d/.test(password) &&
  ![user.email, user.userName].includes(password.trim().toLowerCase());

const toMe = (user: MockUser): ConsoleMeDto => ({
  userId: user.userId,
  email: user.email,
  displayName: user.displayName,
  roles: user.roles.map((key) => ({ key, name: db().roles.find((role) => role.key === key)?.name ?? key })),
  permissions: permissionsOf(user),
  institution: user.institution,
  mustChangePassword: user.mustChangePassword,
  environment: env.demo ? 'Demo' : 'Development',
  demoEnabled: env.demo,
});

function startSession(user: MockUser): ConsoleLoginResponse {
  mockSession.set(user.userId);
  user.lastSignInAt = new Date().toISOString();
  saveDb();
  return {
    accessToken: tokenFor(user.userId),
    accessTokenExpiresAt: new Date(Date.now() + ACCESS_TOKEN_MS).toISOString(),
    user: toMe(user),
  };
}

const findByEmail = (email: string) =>
  db().users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase());

export const authHandlers = [
  http.post(api(AuthRoutes.login), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;

    const { userNameOrEmail, password } = (await request.json()) as LoginRequest;
    const key = userNameOrEmail.trim().toLowerCase();
    const attempts = db().failedSignIns[key] ?? { count: 0, lockedUntil: null };
    if (attempts.lockedUntil && attempts.lockedUntil > Date.now()) {
      return fail(401, 'AUTH_LOCKED_OUT', 'Too many tries.');
    }

    // An email has "@"; anything else is a username (the API's rule).
    const user = key.includes('@') ? findByEmail(key) : db().users.find((candidate) => candidate.userName === key);
    // A deactivated account gets the same answer as a wrong password, so the page reveals nothing.
    if (!user || !user.isActive || user.password !== password) {
      attempts.count += 1;
      attempts.lockedUntil = attempts.count >= MAX_FAILED_SIGN_INS ? Date.now() + LOCKOUT_MS : null;
      db().failedSignIns[key] = attempts;
      saveDb();
      return fail(401, attempts.lockedUntil ? 'AUTH_LOCKED_OUT' : 'AUTH_INVALID_CREDENTIALS', 'Sign-in failed.');
    }

    db().failedSignIns = Object.fromEntries(Object.entries(db().failedSignIns).filter(([email]) => email !== key));
    saveDb();
    return ok(startSession(user));
  }),

  http.post(api(AuthRoutes.refresh), async () => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = db().users.find((candidate) => candidate.userId === mockSession.get());
    return user ? ok(startSession(user)) : fail(401, 'AUTH_SESSION_ENDED', 'Your session has ended.');
  }),

  http.post(api(AuthRoutes.logout), async () => {
    await simulateNetwork();
    mockSession.clear();
    return ok({});
  }),

  http.get(api(AuthRoutes.me), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePolicy(request, 'ConsoleUser');
    return caller instanceof Response ? caller : ok(toMe(caller));
  }),

  http.post(api(AuthRoutes.changePassword), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requirePolicy(request, 'SignedIn');
    if (user instanceof Response) return user;
    const { currentPassword, newPassword } = (await request.json()) as ChangePasswordRequest;
    if (user.password !== currentPassword)
      return fail(400, 'AUTH_INVALID_CREDENTIALS', 'The current password is not right.');
    if (!strongPassword(newPassword, user)) return fail(400, 'AUTH_WEAK_PASSWORD', 'The password is too weak.');
    if (newPassword === user.password || user.previousPasswords.includes(newPassword)) {
      return fail(400, 'AUTH_PASSWORD_REUSED', 'That password was used before.');
    }
    user.previousPasswords.push(user.password);
    user.password = newPassword;
    user.mustChangePassword = false;
    saveDb();
    return ok({});
  }),

  http.post(api(AuthRoutes.forgotPassword), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const { email } = (await request.json()) as ForgotPasswordRequest;
    const user = findByEmail(email);
    if (user) {
      const token = `mock-reset-${crypto.randomUUID()}`;
      db().resetTokens.push({ token, userId: user.userId, expiresAt: Date.now() + RESET_TOKEN_MS });
      db().lastResetLink = `${paths.resetPassword}?token=${encodeURIComponent(token)}`;
      saveDb();
    }
    // Always 200: the answer never reveals whether an account exists.
    return ok({});
  }),

  http.post(api(AuthRoutes.resetPassword), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const { token, newPassword } = (await request.json()) as ResetPasswordRequest;
    const entry = db().resetTokens.find((candidate) => candidate.token === token && candidate.expiresAt > Date.now());
    const user = entry && db().users.find((candidate) => candidate.userId === entry.userId);
    if (!entry || !user) return fail(400, 'AUTH_TOKEN_INVALID', 'This link is not valid.');
    if (!strongPassword(newPassword, user)) return fail(400, 'AUTH_WEAK_PASSWORD', 'The password is too weak.');
    user.previousPasswords.push(user.password);
    user.password = newPassword;
    db().resetTokens = db().resetTokens.filter((candidate) => candidate.token !== token);
    db().lastResetLink = null;
    saveDb();
    return ok({});
  }),

  http.get(api(AuthRoutes.demoPersonas), async () => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    return env.demo ? ok(personaFixtures) : fail(404, 'NOT_FOUND', 'Not found.');
  }),

  http.post(api(AuthRoutes.demoSignInPattern), async ({ params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = env.demo ? db().users.find((candidate) => candidate.personaKey === params.key) : undefined;
    return user ? ok(startSession(user)) : fail(404, 'NOT_FOUND', 'This demo persona does not exist.');
  }),
];
