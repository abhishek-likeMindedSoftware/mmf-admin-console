import type { AuditEntryDto } from '@mmf/shared';
import {
  type MockProfileQuestion,
  type MockProfileSection,
  type MockProfileTemplate,
  profileQuestionFixtures,
  profileSectionFixtures,
  profileTemplateFixtures,
} from './fixtures/profiles';
import { type MockRole, roleFixtures } from './fixtures/roles';
import { type MockStudent, studentFixtures } from './fixtures/students';
import { type MockUser, staffFixtures } from './fixtures/staff';

/**
 * The mock database (DHE_CONSOLE_PLAN.md section 9.2), kept in sessionStorage so a reload or persona switch keeps the
 * story going. Each milestone adds its tables here.
 */
export interface MockDb {
  users: MockUser[];
  roles: MockRole[];
  profileTemplates: MockProfileTemplate[];
  profileSections: MockProfileSection[];
  profileQuestions: MockProfileQuestion[];
  students: MockStudent[];
  /** AuditLog rows the mock writes (newest last). */
  audit: AuditEntryDto[];
  failedSignIns: Record<string, { count: number; lockedUntil: number | null }>;
  resetTokens: { token: string; userId: string; expiresAt: number }[];
  /** The last password reset link "emailed", shown in the mock control panel. */
  lastResetLink: string | null;
}

// Bump the version when the shape changes, so an older saved database is replaced, not misread.
const STORAGE_KEY = 'mmf-console-mock-db-v5';

const seed = (): MockDb => ({
  users: staffFixtures(),
  roles: roleFixtures(),
  profileTemplates: profileTemplateFixtures(),
  profileSections: profileSectionFixtures(),
  profileQuestions: profileQuestionFixtures(),
  students: studentFixtures(),
  audit: [],
  failedSignIns: {},
  resetTokens: [],
  lastResetLink: null,
});

let current: MockDb | null = null;

export function db(): MockDb {
  if (current) return current;
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    current = saved ? (JSON.parse(saved) as MockDb) : seed();
  } catch {
    current = seed();
  }
  return current;
}

export function saveDb(): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db()));
  } catch {
    // sessionStorage full: keep the state in memory only (section 9.2).
  }
}

export function resetDb(): void {
  current = seed();
  saveDb();
}
