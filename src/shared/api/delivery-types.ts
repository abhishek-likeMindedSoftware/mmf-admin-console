// The console Deliveries contract (DHE_CONSOLE_PLAN.md sections 8.2 and 8.3, C6). Mirrors MyMassFuture.Shared.DTOs.Deliveries.
import type { IsoDateTime } from './types';
import type { ActionStateDto, AuditEntryDto, ChannelType, DeliveryStatus, HousingInterest, InstitutionRef } from './console-types';

/** `claim` for the enrollment intent record, `withdraw` for the withdrawal record (as in the payload). */
export type DeliveryActionName = 'claim' | 'withdraw';

export interface DeliveryRowDto {
  id: string;
  claimNumber: string;
  action: DeliveryActionName;
  /** College users get only the id and the display name (03-business-rules.md section 10). */
  student: { studentId: string; displayName: string };
  institution: InstitutionRef;
  channelType: ChannelType;
  status: DeliveryStatus;
  attemptCount: number;
  lastAttemptAt: IsoDateTime | null;
  lastError: string | null;
  programName: string | null;
  housingInterest: HousingInterest | null;
  acknowledgedAt: IsoDateTime | null;
  acknowledgedBy: string | null;
  createdAt: IsoDateTime;
}

export interface DeliveryAttemptDto {
  attemptNumber: number;
  attemptedAt: IsoDateTime;
  succeeded: boolean;
  httpStatus: number | null;
  error: string | null;
  durationMs: number;
  /** `system` for the send that follows a submit or withdraw, otherwise the staff member who resent it. */
  triggeredBy: string;
  resendReason: string | null;
}

export interface DeliveryDetailDto extends DeliveryRowDto {
  payloadVersion: string;
  /** The enrollment intent record exactly as sent (payload v1.0). */
  payload: unknown;
  attempts: DeliveryAttemptDto[];
  history: AuditEntryDto[];
  /** `Resend` for DHE staff, `Acknowledge` for the college user. */
  actions: ActionStateDto[];
}

export interface AcknowledgeDeliveriesRequest {
  ids: string[];
}

export interface AcknowledgeSkippedDto {
  id: string;
  /** Empty when the record was not found. */
  claimNumber: string;
  reason: string;
}

export interface AcknowledgeResultDto {
  acknowledged: number;
  skipped: AcknowledgeSkippedDto[];
}
