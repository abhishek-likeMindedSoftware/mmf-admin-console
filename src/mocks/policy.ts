import type { ConsoleRole } from '@mmf/shared';

/** The API policies (MASTER_PLAN.md section 5.3) the mocks enforce, so a wrongly shown button gets a real 403. */
export const policies = {
  SignedIn: null,
  // Every account in the console mock is a console account (portal accounts are never in it), custom roles included.
  ConsoleUser: null,
  Staff: ['ProgramAdministrator', 'OperationsAnalyst', 'ReadOnly'],
  StaffOperator: ['ProgramAdministrator', 'OperationsAnalyst'],
  ProgramAdministrator: ['ProgramAdministrator'],
  InstitutionUser: ['InstitutionUser'],
  DeliveryReader: ['ProgramAdministrator', 'OperationsAnalyst', 'ReadOnly', 'InstitutionUser'],
} as const satisfies Record<string, readonly ConsoleRole[] | null>;

export type PolicyName = keyof typeof policies;

export function satisfies(roles: readonly ConsoleRole[], policy: PolicyName): boolean {
  const allowed: readonly ConsoleRole[] | null = policies[policy];
  return allowed === null || roles.some((role) => allowed.includes(role));
}
