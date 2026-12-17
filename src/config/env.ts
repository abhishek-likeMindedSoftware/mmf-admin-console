import { z } from 'zod';

// The console's settings, read once and checked (vite.config.ts checks the same at build time). VITE_ values are
// compiled into the public bundle, so they never hold secrets.
const schema = z.object({
  VITE_API_MODE: z.enum(['mock', 'live']),
  VITE_API_BASE_URL: z.url(),
  VITE_PORTAL_URL: z.url(),
  VITE_DEMO: z.enum(['true', 'false']).default('false'),
  VITE_MOCK_LATENCY_MS: z.coerce.number().int().min(0).default(0),
  // A Google Maps browser key, restricted by HTTP referrer to the console's addresses and to Places API (New). Optional:
  // without it, address fields are plain text inputs.
  VITE_GOOGLE_MAPS_API_KEY: z.string().trim().optional(),
});

const parsed = schema.safeParse(import.meta.env);
if (!parsed.success) {
  throw new Error(`Console configuration is not valid: ${z.prettifyError(parsed.error)}`);
}

const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const env = {
  apiMode: parsed.data.VITE_API_MODE,
  isMock: parsed.data.VITE_API_MODE === 'mock',
  apiBaseUrl: trimSlash(parsed.data.VITE_API_BASE_URL),
  /** The API's host, where the live message channel (SignalR, `/hubs`) lives. In development it is the dev server, which proxies `/hubs`. */
  hubBaseUrl: new URL(parsed.data.VITE_API_BASE_URL).origin,
  portalUrl: trimSlash(parsed.data.VITE_PORTAL_URL),
  /** Shows persona buttons and the Demo menu; the API must also allow demo (Demo:Enabled). */
  demo: parsed.data.VITE_DEMO === 'true',
  mockLatencyMs: parsed.data.VITE_MOCK_LATENCY_MS,
  /** Turns on address lookup in address fields; undefined when not set. */
  googleMapsApiKey: parsed.data.VITE_GOOGLE_MAPS_API_KEY || undefined,
} as const;

/** The app's name: browser tab titles end with it. */
export const APP_NAME = 'DHE Console';
/** The product the console belongs to, shown before the app name in the top bar and on the sign-in pages. */
export const PRODUCT_NAME = 'MyMassFuture';
