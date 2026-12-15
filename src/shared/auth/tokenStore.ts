/**
 * The access token, kept in memory only: never localStorage or sessionStorage (CLAUDE.md, front-end rules). A page
 * reload loses it on purpose; the app gets a new one from the HttpOnly refresh cookie.
 */
let accessToken: string | null = null;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string): void => {
    accessToken = token;
  },
  clear: (): void => {
    accessToken = null;
  },
};
