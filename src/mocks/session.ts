/**
 * Stands in for the HttpOnly refresh cookie: the signed-in user id in sessionStorage. Mock access tokens are
 * `mock.<userId>` (section 9.2).
 */
const SESSION_KEY = 'mmf-console-mock-session';
const TOKEN_PREFIX = 'mock.';

export const mockSession = {
  get: (): string | null => sessionStorage.getItem(SESSION_KEY),
  set: (userId: string) => sessionStorage.setItem(SESSION_KEY, userId),
  clear: () => sessionStorage.removeItem(SESSION_KEY),
};

export const tokenFor = (userId: string) => `${TOKEN_PREFIX}${userId}`;

export function userIdFromRequest(request: Request): string | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  return token.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
}
