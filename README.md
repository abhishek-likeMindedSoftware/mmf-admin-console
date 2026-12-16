# DHE Console

The MyMassFuture DHE Console is the app DHE staff and institution users sign in to. They use it to run Direct Admissions: data sources, offer files, students, the work queue, deliveries, content and reports. The full plan is in [Documents/DHE_CONSOLE_PLAN.md](../Documents/DHE_CONSOLE_PLAN.md). Read that plan before you add a page.

This folder holds milestones C0 (foundation) and C1 (shell and sign-in). The feature pages arrive milestone by milestone, starting with C2. Until a page is built, its route shows a "coming in Cn" page.

## Getting started

You need Node 22.12 or later.

```bash
cd FrontendConsole
npm install
npm run dev          # http://localhost:5174, mock API, persona buttons on the sign-in page
```

Out of the box the app runs against the **mock API** (MSW), so no backend is needed. Sign in with a persona button, or with an email from the table below and the mock-only password `Demo!2027`.

| Persona        | Email                     | Role                                                    |
| -------------- | ------------------------- | ------------------------------------------------------- |
| Super Admin    | superadmin@example.org    | Super Administrator: users and roles                    |
| Erin Walsh     | erin.walsh@example.org    | Program Administrator                                   |
| Luis Ortega    | luis.ortega@example.org   | Operations Analyst                                      |
| Dana Kim       | dana.kim@example.org      | Institution User, Salem State University                |
| Read-only demo | readonly.demo@example.org | Read Only                                               |
| New analyst    | new.analyst@example.org   | Operations Analyst who must change their password first |

The mock password exists only in mock builds. Accounts on the real API use `Seed:DemoPassword` from user secrets.

## Scripts

| Script                            | What it does                                     |
| --------------------------------- | ------------------------------------------------ |
| `npm run dev`                     | Dev server on port 5174                          |
| `npm run build`                   | Type check, then the production build in `dist/` |
| `npm run preview`                 | Serves `dist/` on port 5174                      |
| `npm run lint`                    | ESLint with zero warnings allowed                |
| `npm run lint:fix`                | ESLint with automatic fixes                      |
| `npm run format` / `format:check` | Prettier                                         |
| `npm run typecheck`               | TypeScript only                                  |
| `npm test` / `test:watch`         | Vitest and React Testing Library                 |

Before you hand in a change, run `npm run lint`, `npm run build` and `npm test`. All three must pass.

## Environment

Settings come from `.env.*` files. Vite checks them when it starts and stops if one is missing or wrong. The app reads them only through `src/config/env.ts`.

| Variable               | Meaning                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `VITE_API_MODE`        | `mock` (MSW in the browser) or `live` (the real API)                                              |
| `VITE_API_BASE_URL`    | API base URL, ending in `/api`. In development `http://localhost:5174/api` (see below)            |
| `API_PROXY_TARGET`     | Live mode in development: where the dev server forwards `/api` (default `https://localhost:7101`) |
| `VITE_PORTAL_URL`      | Student portal URL, used for preview links                                                        |
| `VITE_DEMO`            | `true` shows persona sign-in and the "Demo view" switcher. The API must have demo on too          |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional. Google Maps browser key for address lookup (Institutions). Restrict it by HTTP referrer and to Places API (New). Put it in `.env.local`, never in a committed file |
| `VITE_MOCK_LATENCY_MS` | Delay added to each mock response, so loading states can be seen                                  |

- `.env.development` uses the mock API with demo on.
- `.env.production` uses the live API with demo off. The deployment supplies the two URLs.
- To work against the local API, put `VITE_API_MODE=live` in a `.env.development.local` file. That file is not committed. The dev server then forwards `/api` to the API, so the console and the API share one origin. Keep `VITE_API_BASE_URL` on `http://localhost:5174/api`: the refresh cookie is SameSite=Strict, and pointing straight at `https://localhost:7101` makes the browser drop it, so every reload signs you out.

A live build drops every mock module and `mockServiceWorker.js` from `dist/`.

## Architecture

```
src/
  main.tsx            Entry: starts MSW in mock builds only, then renders the router
  config/env.ts       Typed, validated environment (the only reader of import.meta.env)
  app/                Store, providers, SessionGate, the route tree, paths and the feature route table
  api/                Console API: axios client, RTK Query base API, endpoint slices, routes, error messages
  auth/               Session slice, permission map (plan 7.3), useCan, route guards
  layout/             Shell: top bar, side nav (rail and drawer), user menu, search, skip link, navigation (plan 7.2)
  features/<area>/    One folder per area (auth, errors, and from C2 on students, work-queue, ...)
  mocks/              MSW handlers, mock database, fixtures and the dev panel (left out of live builds)
  shared/             @mmf/shared: theme, API client, formatters, hooks and reusable components
  styles/index.scss   Console styles on top of the shared theme
  test/               Vitest setup, the MSW node server and renderApp
```

### Shared code (`@mmf/shared`)

`src/shared` holds everything the student portal will reuse: the theme, the API client with token refresh, the error helpers, the formatters, the focus trap and the components. Import it as `@mmf/shared`, never by a relative path from outside the folder. When the portal starts, the folder moves to its own package and the imports stay the same. Nothing in `src/shared` may import from the console's own folders.

Components: `PageHeader`, `SectionCard`, `StatCard`, `Avatar`, `StatusBadge` (with `ToneBadge` and `PriorityBadge`), `MoneyText`, `DateText`, `EmptyState`, `LoadingPlaceholder`, `ErrorState`, `EditOffcanvas`, `DropdownMenu`, and the form parts `TextField`, `PasswordField`, `FormAlert` and `SubmitButton`. Pages are built from these. Do not create a second version of any of them.

### Sign-in and the session

- The access token is kept in memory only (`shared/auth/tokenStore`). It is never written to `localStorage` or `sessionStorage`, and ESLint blocks `localStorage` outside `shared/storage`.
- The refresh token is the HttpOnly cookie `mmf_rt_console`, set by the API. Every request is sent with credentials.
- When the app loads, `SessionGate` tries one refresh before it shows any page. That is how a reload keeps you signed in.
- On a 401 the client refreshes once and retries the request once. Requests that arrive while the refresh is running wait for it. If the refresh fails, the session ends and you go back to the sign-in page.
- A user who must change their password is sent to `/change-password` until they do.

### Routing and permissions

- `app/featureRoutes.ts` lists every console page from plan 7.5, with its permission and milestone. To build a page, add `lazy: lazyPage(() => import(...), (m) => m.Page)` to its entry. Every page is lazy-loaded.
- `RequirePermission` checks the permission map in `auth/permissions.ts`. A route can take a list of permissions, and any one of them is enough (the hub pages use this). Hiding a button is only a convenience: the API is the security boundary.
- The side menu (`layout/navigation.ts`) follows the customer design's groups and names (plan 7.2) and is filtered by the same map. `activeNavItem` picks the one current item: the item whose path covers the most of the address, or one of its `alsoActiveFor` prefixes.
- Content & Rules (`/content-rules`) and Reference Data (`/reference`) are hub pages built from `features/hubs/hubs.ts`. To add a page under one, add a link there.

### Calling the API

- Add endpoints with `baseApi.injectEndpoints` in `src/api/<area>Api.ts`. Put URLs in `api/routes.ts` and types in `shared/api/console-types.ts` (later generated from Swagger).
- Never call `fetch` (ESLint blocks it) or axios from a component.
- Errors arrive as `ApiError`. Show them with `useErrorMessage()` or `<ErrorState>`, which use the plan 8.5 messages.

### Mock API

- The handlers in `src/mocks/handlers` follow the console API contract (plan section 8), including the policy checks and error codes.
- Mock data is kept in `sessionStorage`, so a reload keeps your changes.
- The "Mock API" panel (bottom right, mock builds only) can slow the network, make the next request fail with a 500, open the last password reset link, and reset the mock data.

## Conventions

- **Accessibility (WCAG 2.1 AA):** one h1 per page (from `PageHeader`), a label on every input, an accessible name on every icon button, and a 3px #FFC107 focus outline. Everything must work with the keyboard, Escape closes overlays and returns focus, and tap targets are 44px. ESLint runs `jsx-a11y` in strict mode.
- **Forms:** react-hook-form with zod schemas that match the API validation. Errors are announced with `aria-live="polite"`.
- **Dates and money:** dates arrive in UTC and are shown in Eastern Time (`formatDateTime`, `DateText`). Money is whole dollars and always has a label (`MoneyText`).
- **Writing:** plain language, sentence case headings, no em dashes.
- **Tests:** test what the user sees. Use `renderApp(path)` with `signedInAs(email)` for page tests against the mock API.
