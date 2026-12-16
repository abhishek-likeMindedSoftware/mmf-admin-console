/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODE: 'mock' | 'live';
  readonly VITE_API_BASE_URL: string;
  readonly VITE_PORTAL_URL: string;
  readonly VITE_DEMO: 'true' | 'false';
  readonly VITE_MOCK_LATENCY_MS: string;
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
