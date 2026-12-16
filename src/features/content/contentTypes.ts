import type { ContentDetailDto, ContentType, UpdateContentRequest } from '@mmf/shared';
import { z } from 'zod';

// The four content types of the console (DHE_CONSOLE_PLAN.md section 11, "Content and rules") and the editor's form.
// The limits mirror the API (ContentKinds.cs): title 150, page 40, subject 200, body 20,000 characters.

export const TITLE_MAX = 150;
export const PAGE_MAX = 40;
export const SUBJECT_MAX = 200;
export const BODY_MAX = 20_000;

/** How long the editor waits after the last keystroke before it asks the API for a new preview. */
export const PREVIEW_DEBOUNCE_MS = 600;

export interface ContentTypeConfig {
  type: ContentType;
  /** The tab and page title (title case, as in the side menu). */
  title: string;
  /** One item, in a sentence ("acknowledgment"). */
  singular: string;
  description: string;
  /** The header of the key column: blocks have keys, templates have codes. */
  keyLabel: string;
  /** The header of the title column. */
  titleLabel: string;
  /** The label of the body field in the editor. */
  bodyLabel: string;
  bodyHint: string;
}

export const contentTypes: Record<ContentType, ContentTypeConfig> = {
  blocks: {
    type: 'blocks',
    title: 'Content Blocks',
    singular: 'content block',
    description: 'Page text students see in the portal, such as the welcome text and the frequently asked questions.',
    keyLabel: 'Key',
    titleLabel: 'Title',
    bodyLabel: 'Text (Markdown)',
    bodyHint: 'Use Markdown: ### for a heading, a blank line between paragraphs, 1. for a numbered list.',
  },
  acknowledgments: {
    type: 'acknowledgments',
    title: 'Acknowledgments',
    singular: 'acknowledgment',
    description: 'The statements students accept when they claim a spot.',
    keyLabel: 'Code',
    titleLabel: 'Text',
    bodyLabel: 'Text',
    bodyHint: 'Plain text. A blank line starts a new paragraph.',
  },
  consents: {
    type: 'consents',
    title: 'Consents',
    singular: 'consent',
    description: 'The consents students and guardians give when a spot is claimed.',
    keyLabel: 'Code',
    titleLabel: 'Text',
    bodyLabel: 'Text',
    bodyHint: 'Plain text. A blank line starts a new paragraph.',
  },
  'email-templates': {
    type: 'email-templates',
    title: 'Email Templates',
    singular: 'email template',
    description: 'The emails the portal sends, in each language. A language without a published version uses English.',
    keyLabel: 'Code',
    titleLabel: 'Subject',
    bodyLabel: 'Body (HTML)',
    bodyHint: 'HTML, such as <p> for a paragraph and <a href="{{portal_link}}"> for a link.',
  },
};

export const contentTypeList: ContentTypeConfig[] = Object.values(contentTypes);

export const isContentType = (value: string | undefined): value is ContentType =>
  value !== undefined && Object.hasOwn(contentTypes, value);

/** The note under acknowledgments and consents (plan section 11). */
export const VERSION_NOTE =
  'Claims record the version each student accepted. Publishing a new version does not change past claims.';

type TextKey = 'body' | 'title' | 'page' | 'subject';

/** The zod schema for a type, mirroring the API's checks (ContentKinds.cs Validate and ValidateFields). */
export function contentSchema(type: ContentType) {
  return z
    .object({
      title: z.string(),
      page: z.string(),
      subject: z.string(),
      body: z.string(),
      isRequired: z.boolean(),
      appliesTo: z.enum(['', 'Student', 'Guardian']),
      under18Only: z.boolean(),
    })
    .superRefine((values, context) => {
      const check = (field: TextKey, label: string, max: number, required: boolean) => {
        const text = values[field].trim();
        if (required && text.length === 0) {
          context.addIssue({ code: 'custom', path: [field], message: `Enter the ${label}.` });
        } else if (text.length > max) {
          const message = `Use ${max.toLocaleString('en-US')} characters or fewer.`;
          context.addIssue({ code: 'custom', path: [field], message });
        }
      };
      check('body', 'text', BODY_MAX, true);
      if (type === 'blocks') {
        check('title', 'title', TITLE_MAX, false);
        check('page', 'page', PAGE_MAX, true);
      }
      if (type === 'email-templates') {
        check('subject', 'subject', SUBJECT_MAX, true);
      }
      if (type === 'consents' && values.appliesTo === '') {
        context.addIssue({ code: 'custom', path: ['appliesTo'], message: 'Choose who gives the consent.' });
      }
    });
}

/** The editor's form: every type's fields, of which each type checks its own. */
export type ContentForm = z.infer<ReturnType<typeof contentSchema>>;

export function contentFormValues(item: ContentDetailDto): ContentForm {
  return {
    title: item.title ?? '',
    page: item.page ?? '',
    subject: item.subject ?? '',
    body: item.body,
    isRequired: item.isRequired ?? true,
    appliesTo: item.appliesTo ?? '',
    under18Only: item.under18Only ?? false,
  };
}

/** The request for a type: only the fields the type has. */
export function toUpdateRequest(type: ContentType, values: ContentForm): UpdateContentRequest {
  const body = values.body.trim();
  switch (type) {
    case 'blocks':
      return { body, title: values.title.trim() || null, page: values.page.trim() };
    case 'acknowledgments':
      return { body, isRequired: values.isRequired };
    case 'consents':
      return {
        body,
        appliesTo: values.appliesTo === '' ? undefined : values.appliesTo,
        under18Only: values.under18Only,
      };
    case 'email-templates':
      return { body, subject: values.subject.trim() };
  }
}

/** The text with `{{field}}` put in place of the selection, and where the cursor goes after it. */
export function insertMergeField(
  text: string,
  field: string,
  start: number,
  end: number,
): { text: string; cursor: number } {
  const token = `{{${field}}}`;
  const from = Math.max(0, Math.min(start, text.length));
  const to = Math.max(from, Math.min(end, text.length));
  return { text: text.slice(0, from) + token + text.slice(to), cursor: from + token.length };
}

/**
 * The preview as a whole document for the sandboxed iframe: the server's HTML (values already encoded) with plain
 * styles. The iframe has `sandbox=""`, so nothing in it runs.
 */
export function previewDocument(html: string): string {
  return [
    '<!DOCTYPE html><html><head><meta charset="utf-8">',
    '<style>body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1B2733;font-size:16px;',
    'line-height:1.5;margin:16px;}a{color:#1A4785;}h1,h2,h3{color:#153E5A;}</style>',
    `</head><body>${html}</body></html>`,
  ].join('');
}
