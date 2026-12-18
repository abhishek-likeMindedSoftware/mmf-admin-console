// The console contract for content blocks, acknowledgments, consents and email templates (DHE_CONSOLE_PLAN.md section 8.2).
import type { IsoDateTime } from './types';
import type { ActionStateDto, PublishStatus } from './console-types';

/** The content types as they appear in the routes (`/console/content/{type}` and `/content/:type`). */
export type ContentType = 'blocks' | 'acknowledgments' | 'consents' | 'email-templates';
/** How a body is written: Markdown (blocks), HTML (email templates) or plain text (acknowledgments, consents). */
export type ContentFormat = 'markdown' | 'html' | 'text';
export type ConsentParty = 'Student' | 'Guardian';
/** Edit, NewVersion, Publish, Translate, Retire. */
export type ContentAction = 'Edit' | 'NewVersion' | 'Publish' | 'Translate' | 'Retire';

/**
 * One version of a content item. `key` is the block key or the template code. Acknowledgments and consents are always
 * `en`; their `title` is the text, an email template's is the subject.
 */
export interface ContentRowDto {
  id: string;
  key: string;
  language: string;
  version: number;
  status: PublishStatus;
  title: string | null;
  publishedAt: IsoDateTime | null;
  publishedBy: string | null;
  updatedAt: IsoDateTime;
}

export interface ContentDetailDto extends ContentRowDto {
  format: ContentFormat;
  body: string;
  /** Email templates only. */
  subject: string | null;
  /** Content blocks only. */
  page: string | null;
  /** Acknowledgments only. */
  isRequired: boolean | null;
  /** Acknowledgments only: the position in the claim's agreements step, lowest first. */
  sortOrder: number | null;
  /** Consents only. */
  appliesTo: ConsentParty | null;
  /** Consents only. */
  under18Only: boolean | null;
  /** The merge fields the type allows, without the braces. */
  mergeFields: string[];
  /** The other languages the item has a version in. */
  otherLanguages: string[];
  actions: ActionStateDto[];
}

/** A draft's new values; the fields that apply depend on the type. */
export interface UpdateContentRequest {
  body: string;
  title?: string | null;
  subject?: string | null;
  page?: string | null;
  isRequired?: boolean;
  /** Acknowledgments only; left out keeps the current position. */
  sortOrder?: number;
  appliesTo?: ConsentParty;
  under18Only?: boolean;
}

/**
 * A new item's first draft. An acknowledgment's `code` is lowercase letters, digits and underscores and never changes. An
 * email template's `code` is one of the system codes (`ContentCodeDto`), with a `language` it has no version in yet and a `subject`.
 */
export interface CreateContentRequest {
  code: string;
  body: string;
  /** Acknowledgments only. */
  isRequired?: boolean;
  /** Acknowledgments only; left out puts the item last. */
  sortOrder?: number;
  /** Email templates only. */
  language?: string;
  /** Email templates only. */
  subject?: string;
}

/** A code the system uses for a type (email templates), when it is used, and the languages that already have a version. */
export interface ContentCodeDto {
  code: string;
  description: string;
  languages: string[];
}

export interface TranslateContentRequest {
  language: string;
}

export interface ContentPreviewRequest {
  type: ContentType;
  body: string;
  subject?: string | null;
  language: string;
}

/** Rendered with Maya's data: the subject as plain text and the body as HTML. */
export interface ContentPreviewDto {
  subject: string | null;
  html: string;
}

/** What Seed missing content added (`POST /console/system-content/seed`, Super Administrators). */
export interface SeedSystemContentResultDto {
  seededAt: IsoDateTime;
  /** Rows added in all; 0 when nothing was missing. */
  added: number;
  /** One line for each kind that got rows, such as "Email templates: 2 added." */
  changes: string[];
}
