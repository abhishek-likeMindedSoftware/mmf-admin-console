// The console contract for DOCX document templates (DHE_CONSOLE_PLAN.md section 8.2, "document templates").
import type { IsoDateTime } from './types';
import type { ActionStateDto, PublishStatus } from './console-types';

export type DocumentTemplateCode = 'claim_receipt' | 'offer_letter' | 'withdrawal_confirmation';
/** Download, Preview, Publish. */
export type DocumentTemplateAction = 'Download' | 'Preview' | 'Publish';

/**
 * One version of a DOCX letter template. `unknownPlaceholders` lists the `[placeholders]` in the file that the code does
 * not allow, written with their brackets; publish is blocked while it is not empty.
 */
export interface DocumentTemplateDto {
  id: string;
  code: DocumentTemplateCode;
  language: string;
  title: string;
  fileName: string;
  version: number;
  status: PublishStatus;
  uploadedAt: IsoDateTime;
  uploadedBy: string;
  publishedAt: IsoDateTime | null;
  publishedBy: string | null;
  unknownPlaceholders: string[];
  actions: ActionStateDto[];
}

/** An allowed placeholder (`[Claim Number]`), what it holds, and its value for Maya Santos. */
export interface MergeFieldDto {
  placeholder: string;
  description: string;
  sample: string;
}

export interface MergeFieldsDto {
  code: DocumentTemplateCode;
  fields: MergeFieldDto[];
}
