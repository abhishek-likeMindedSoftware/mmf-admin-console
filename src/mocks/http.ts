import { HttpResponse } from 'msw';
import type { ApiResponse } from '@mmf/shared';
import { allPermissions, type Permission } from '@/auth/permissions';
import { env } from '@/config/env';
import { db } from './db';
import { applyDevControls } from './devControls';
import type { MockUser } from './fixtures/staff';
import { type PolicyName, satisfies } from './policy';
import { userIdFromRequest } from './session';

/** The full URL of an API route, as the console calls it. */
export const api = (route: string) => `${env.apiBaseUrl}${route}`;

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  400: 'BadRequest',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'NotFound',
  409: 'Conflict',
  500: 'InternalServerError',
};

function envelope(status: number, message: string, data: unknown, errorCode: string | null): ApiResponse<unknown> {
  return {
    timestamp: new Date().toISOString(),
    status,
    statusText: STATUS_TEXT[status] ?? String(status),
    message,
    data,
    ...(errorCode ? { errorCode } : {}),
  };
}

export const ok = (data: unknown, status = 200, message = 'Success') =>
  HttpResponse.json(envelope(status, message, data, null), { status });

export const fail = (status: number, errorCode: string, message: string, data: unknown = null) =>
  HttpResponse.json(envelope(status, message, data, errorCode), { status });

/** Latency and the "next request fails" switch, before every handler. Returns the failure response when it fires. */
export async function simulateNetwork(): Promise<Response | null> {
  return (await applyDevControls()) ? fail(500, 'UNEXPECTED_ERROR', 'Simulated server error.') : null;
}

/**
 * The caller for a protected route, or the 401 or 403 envelope to return, the same as the API's policies:
 * `const caller = requirePolicy(request, 'Staff'); if (caller instanceof Response) return caller;`
 */
export function requirePolicy(request: Request, policy: PolicyName): MockUser | Response {
  const userId = userIdFromRequest(request);
  const user = userId ? db().users.find((candidate) => candidate.userId === userId) : undefined;
  if (!user) return fail(401, 'AUTH_SESSION_ENDED', 'Your session has ended.');
  if (!satisfies(user.roles, policy)) return fail(403, 'FORBIDDEN', 'You do not have access to this.');
  return user;
}

/**
 * The caller when their roles grant the permission, or any one of a list (Security > Roles), or the 401 or 403
 * envelope to return.
 */
export function requirePermission(request: Request, access: Permission | readonly Permission[]): MockUser | Response {
  const caller = requirePolicy(request, 'SignedIn');
  if (caller instanceof Response) return caller;
  const granted = permissionsOf(caller);
  const needed = typeof access === 'string' ? [access] : access;
  if (!needed.some((permission) => granted.includes(permission))) {
    return fail(403, 'FORBIDDEN', 'You do not have access to this.');
  }
  return caller;
}

/** Everything the user's roles allow: the Super Administrator always has every permission. */
export function permissionsOf(user: MockUser): Permission[] {
  const granted = new Set<Permission>();
  for (const role of db().roles.filter((candidate) => user.roles.includes(candidate.key))) {
    for (const permission of role.isLocked ? allPermissions : role.permissions) granted.add(permission);
  }
  return [...granted];
}
