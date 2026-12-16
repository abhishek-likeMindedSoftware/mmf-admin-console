// The console Data Sources contract (DHE_CONSOLE_PLAN.md sections 8.2 and 8.3, C7). Mirrors MyMassFuture.Shared.DTOs.DataSources.
import type { IsoDateTime } from './types';
import type { ActionStateDto } from './console-types';

export type DataDirection = 'Inbound' | 'Outbound';
export type SourceType = 'FileUpload' | 'Sftp' | 'Api' | 'IdentityProvider';
export type RunStatus = 'Succeeded' | 'Failed' | 'Partial';
export type FieldTransform = 'None' | 'Trim' | 'Upper' | 'ParseDate' | 'LookupCode' | 'Digits';

export interface DataSourceRowDto {
  id: string;
  name: string;
  direction: DataDirection;
  sourceType: SourceType;
  /** When the source runs, in words ("Nightly 02:00 ET", "Manual"). */
  schedule: string | null;
  isActive: boolean;
  lastRunAt: IsoDateTime | null;
  lastRunStatus: RunStatus | null;
}

export interface DataSourceRunDto {
  id: string;
  startedAt: IsoDateTime;
  endedAt: IsoDateTime | null;
  /** `Running` while the run has not ended. */
  status: RunStatus | 'Running';
  recordsRead: number;
  recordsLoaded: number;
  recordsFailed: number;
  message: string | null;
  /** The staff member who pressed Run now; null for a scheduled run. */
  triggeredBy: string | null;
}

export interface FieldMappingDto {
  /** Null for a mapping added in the editor and not saved yet. */
  id: string | null;
  sourceField: string;
  targetEntity: string;
  targetField: string;
  transform: FieldTransform;
  isRequired: boolean;
  sortOrder: number;
}

export interface DataSourceDetailDto extends DataSourceRowDto {
  /** The latest 100 runs, newest first. */
  runs: DataSourceRunDto[];
  /** In their saved order. */
  mappings: FieldMappingDto[];
  /** `RunNow` and `EditMappings`. */
  actions: ActionStateDto[];
}

export interface UpdateMappingsRequest {
  mappings: FieldMappingDto[];
  reason: string;
}
