/// <reference types="vitest/config" />
import { rmSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const API_MODES = ['mock', 'live'];

/** Fails the dev server or build early when a required setting is missing (src/config/env.ts checks again at runtime). */
function checkEnvironment(env: Record<string, string>): void {
  const problems: string[] = [];
  if (!API_MODES.includes(env.VITE_API_MODE ?? '')) problems.push('VITE_API_MODE must be "mock" or "live".');
  for (const key of ['VITE_API_BASE_URL', 'VITE_PORTAL_URL']) {
    if (!URL.canParse(env[key] ?? '')) problems.push(`${key} must be an absolute URL.`);
  }
  if (problems.length > 0) throw new Error(`Console configuration is not valid:\n- ${problems.join('\n- ')}`);
}

/** A live build never ships the mock service worker; mock builds (offline demos) keep it. */
function dropMockWorker(apiMode: string): Plugin {
  return {
    name: 'mmf-drop-mock-worker',
    apply: 'build',
    writeBundle(options) {
      if (apiMode === 'live' && options.dir) rmSync(`${options.dir}/mockServiceWorker.js`, { force: true });
    },
  };
}

const DEFAULT_API_PROXY_TARGET = 'https://localhost:7101';

/**
 * Live mode in development: the dev server forwards /api to the API, so the console and the API share one origin. The
 * refresh cookie is SameSite=Strict, and browsers treat http://localhost:5174 and https://localhost:7101 as different
 * sites (the scheme differs), so without the proxy the cookie is dropped and every reload signs the user out.
 * The target is read without the VITE_ prefix, so it never reaches the bundle.
 */
function apiProxy(apiMode: string, target: string | undefined) {
  if (apiMode !== 'live') return undefined;
  // `secure: false` accepts the ASP.NET Core development certificate.
  return {
    '/api': { target: target || DEFAULT_API_PROXY_TARGET, changeOrigin: true, secure: false },
    // The live message channel (SignalR) runs over a WebSocket.
    '/hubs': { target: target || DEFAULT_API_PROXY_TARGET, changeOrigin: true, secure: false, ws: true },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (mode !== 'test') checkEnvironment(env);
  const proxyTarget = loadEnv(mode, process.cwd(), 'API_').API_PROXY_TARGET;

  return {
    plugins: [react(), dropMockWorker(env.VITE_API_MODE ?? '')],
    resolve: {
      alias: {
        '@mmf/shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { port: 5174, strictPort: true, proxy: apiProxy(env.VITE_API_MODE ?? '', proxyTarget) },
    preview: { port: 5174, strictPort: true },
    css: {
      preprocessorOptions: {
        // Bootstrap 5.3 still uses Sass @import and color functions; silence its deprecation noise, not ours.
        scss: { quietDeps: true, silenceDeprecations: ['import', 'color-functions', 'global-builtin', 'if-function'] },
      },
    },
    build: {
      target: 'es2022',
      sourcemap: true,
      rollupOptions: {
        // Some packages (zod 4) place /* @__PURE__ */ comments where Rollup cannot use them. Rollup drops them and the
        // output is correct, so those notices are silenced for node_modules only; every other warning still shows.
        onwarn(warning, warn) {
          if (warning.code === 'INVALID_ANNOTATION' && warning.id?.includes('node_modules')) return;
          warn(warning);
        },
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router'],
            state: ['@reduxjs/toolkit', 'react-redux', 'axios'],
            forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
      // Whole-page flows (sign in, open a panel, save) run in parallel files under jsdom; give them room.
      testTimeout: 20_000,
      env: {
        VITE_API_MODE: 'mock',
        VITE_API_BASE_URL: 'http://api.test/api',
        VITE_PORTAL_URL: 'http://portal.test',
        VITE_DEMO: 'true',
        VITE_MOCK_LATENCY_MS: '0',
      },
    },
  };
});
