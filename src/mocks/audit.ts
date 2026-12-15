import type { AuditEntryDto } from '@mmf/shared';
import { db } from './db';
import type { MockUser } from './fixtures/staff';

/** One correlation id per request, as the API's audit hook groups the rows a save writes. */
export function auditWriter(user: MockUser, reason: string | null) {
  const correlationId = crypto.randomUUID();
  return (
    action: string,
    entityName: string,
    entityId: string,
    change?: { field: string; from: unknown; to: unknown },
  ) => {
    const entry: AuditEntryDto = {
      id: crypto.randomUUID(),
      occurredAt: new Date().toISOString(),
      actorType: user.institution ? 'Institution' : 'Staff',
      actorId: user.displayName,
      action,
      entityName,
      entityId,
      fieldName: change?.field ?? null,
      oldValue: change ? display(change.from) : null,
      newValue: change ? display(change.to) : null,
      reason: reason?.trim() || null,
      correlationId,
    };
    db().audit.push(entry);
  };
}

const display = (value: unknown): string | null =>
  value === null || value === undefined ? null : typeof value === 'string' ? value : JSON.stringify(value);
