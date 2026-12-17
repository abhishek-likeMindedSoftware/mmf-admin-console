// Architecture rules. FrontendConsole and mmf-student-portal share one folder layout and these same checks (each app
// keeps its own copy of this file, and its own shared/ folder). A failure names the file that broke the rule.
const files = import.meta.glob<string>('/src/**/*.{ts,tsx,scss,css,json}', { query: '?raw', import: 'default', eager: true });
const paths = Object.keys(files);
const source = (p: string): string => files[p] ?? '';

const isTest = (p: string) => /\.test\.tsx?$/.test(p) || p.startsWith('/src/test/');
const isMock = (p: string) => p.startsWith('/src/mocks/');
const isCode = (p: string) => /\.tsx?$/.test(p) && !isTest(p) && !isMock(p);
const code = paths.filter(isCode);

/** Files that may read VITE_ settings directly; everything else imports `env` from config/env. */
const ENV_READERS = new Set<string>(['/src/config/env.ts', '/src/app/AppProviders.tsx', '/src/main.tsx']);

describe('folder layout', () => {
  it.each(['api', 'app', 'auth', 'components', 'config', 'features', 'layout', 'shared', 'styles', 'test'])(
    'has a non-empty src/%s folder',
    (folder) => {
      expect(paths.some((p) => p.startsWith(`/src/${folder}/`))).toBe(true);
    },
  );

  it.each(['/src/main.tsx', '/src/app/routes.tsx', '/src/app/paths.ts', '/src/app/store.ts', '/src/app/hooks.ts', '/src/auth/guards.tsx', '/src/config/env.ts', '/src/test/setup.ts'])(
    'has %s',
    (file) => {
      expect(paths).toContain(file);
    },
  );

  it('puts every feature page in its own features/<name>/ folder', () => {
    const loose = paths.filter((p) => /^\/src\/features\/[^/]+$/.test(p));
    expect(loose).toEqual([]);
  });
});

describe('naming', () => {
  it('names API files <area>Api.ts, never <area>.api.ts', () => {
    expect(paths.filter((p) => p.startsWith('/src/api/') && /\.api\.tsx?$/.test(p))).toEqual([]);
  });

  it('keeps RTK Query endpoint files in src/api', () => {
    const misplaced = code.filter((p) => /Api\.ts$/.test(p) && !p.startsWith('/src/api/') && !p.startsWith('/src/shared/') && !p.startsWith('/src/mocks/'));
    expect(misplaced).toEqual([]);
  });

});

describe('dependencies between layers', () => {
  it('calls the API only through the typed client (no fetch outside shared/api)', () => {
    const offenders = code.filter((p) => !p.startsWith('/src/shared/api/') && /(^|[^.\w])fetch\(/.test(source(p)));
    expect(offenders).toEqual([]);
  });

  it('reads VITE_ settings only in config/env.ts', () => {
    const offenders = code.filter((p) => !ENV_READERS.has(p) && /import\.meta\.env\.VITE_/.test(source(p)));
    expect(offenders).toEqual([]);
  });

  it('never keeps tokens in web storage', () => {
    const offenders = code.filter((p) => /(local|session)Storage\.\w+\([^)]*token/i.test(source(p)));
    expect(offenders).toEqual([]);
  });

  it('uses the shared DateInput, never <input type="date">, outside the DateInput itself', () => {
    const offenders = code.filter((p) => !/\/DateInput\.tsx$/.test(p) && /type=["']date["']/.test(source(p)));
    expect(offenders).toEqual([]);
  });

  it('keeps shared/ free of imports from features, layout and app', () => {
    const offenders = code.filter(
      (p) => p.startsWith('/src/shared/') && /from ['"](?:\.\.\/)+(?:features|layout|app)\//.test(source(p)),
    );
    expect(offenders).toEqual([]);
  });

  it('keeps api/ free of imports from features and layout', () => {
    const offenders = code.filter((p) => p.startsWith('/src/api/') && /from ['"](?:\.\.\/|@\/)(?:features|layout)\//.test(source(p)));
    expect(offenders).toEqual([]);
  });
});
