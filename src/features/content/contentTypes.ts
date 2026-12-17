import type { ContentDetailDto, ContentType, CreateContentRequest, UpdateContentRequest } from '@mmf/shared';
import { z } from 'zod';

// The four content types of the console (DHE_CONSOLE_PLAN.md section 11, "Content and rules") and the editor's form.
// The limits mirror the API (ContentKinds.cs): title 150, page 40, subject 200, body 20,000 characters.

export const TITLE_MAX = 150;
export const PAGE_MAX = 40;
export const SUBJECT_MAX = 200;
export const BODY_MAX = 20_000;
/** An acknowledgment's code (the column holds 40) and its highest position, as in the API (ContentService.cs, AcknowledgmentKind). */
export const CODE_PATTERN = /^[a-z][a-z0-9_]{2,39}$/;
export const SORT_ORDER_MAX = 1000;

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

/** A position is blank (unchanged, or last for a new item) or a whole number from 0 to the maximum. */
export function isValidSortOrder(text: string): boolean {
  const value = text.trim();
  if (value === '') return true;
  return /^\d+$/.test(value) && Number(value) <= SORT_ORDER_MAX;
}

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
      sortOrder: z.string(),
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
      if (type === 'acknowledgments' && !isValidSortOrder(values.sortOrder)) {
        context.addIssue({
          code: 'custom',
          path: ['sortOrder'],
          error: `Enter a whole number from 0 to ${SORT_ORDER_MAX.toLocaleString('en-US')}, or leave it blank.`,
        });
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
    sortOrder: item.sortOrder === null ? '' : String(item.sortOrder),
  };
}

/** The request for a type: only the fields the type has. */
export function toUpdateRequest(type: ContentType, values: ContentForm): UpdateContentRequest {
  const body = values.body.trim();
  switch (type) {
    case 'blocks':
      return { body, title: values.title.trim() || null, page: values.page.trim() };
    case 'acknowledgments':
      return {
        body,
        isRequired: values.isRequired,
        ...(values.sortOrder.trim() === '' ? {} : { sortOrder: Number(values.sortOrder.trim()) }),
      };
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

export { previewDocument } from '@/components/emailDocument';

/** The form of the New acknowledgment panel. */
export const newAcknowledgmentSchema = z.object({
  code: z.string().refine((value) => CODE_PATTERN.test(value.trim()), {
    error: 'Use 3 to 40 lowercase letters, digits or underscores, starting with a letter.',
  }),
  body: z
    .string()
    .trim()
    .min(1, 'Enter the text.')
    .max(BODY_MAX, `Use ${BODY_MAX.toLocaleString('en-US')} characters or fewer.`),
  isRequired: z.boolean(),
  sortOrder: z.string().refine(isValidSortOrder, {
    error: `Enter a whole number from 0 to ${SORT_ORDER_MAX.toLocaleString('en-US')}, or leave it blank.`,
  }),
});

export type NewAcknowledgmentForm = z.infer<typeof newAcknowledgmentSchema>;

/** The form of the New email template panel: a system code, a language it does not have yet, the subject and the HTML body. */
export const newEmailTemplateSchema = z.object({
  code: z.string().min(1, 'Choose a template.'),
  language: z.string().min(1, 'Choose a language.'),
  subject: z
    .string()
    .trim()
    .min(1, 'Enter the subject.')
    .max(SUBJECT_MAX, `Use ${String(SUBJECT_MAX)} characters or fewer.`),
  body: z
    .string()
    .trim()
    .min(1, 'Enter the email text.')
    .max(BODY_MAX, `Use ${BODY_MAX.toLocaleString('en-US')} characters or fewer.`),
});

export type NewEmailTemplateForm = z.infer<typeof newEmailTemplateSchema>;

export function toCreateRequest(values: NewAcknowledgmentForm): CreateContentRequest {
  const sortOrder = values.sortOrder.trim();
  return {
    code: values.code.trim(),
    body: values.body.trim(),
    isRequired: values.isRequired,
    ...(sortOrder === '' ? {} : { sortOrder: Number(sortOrder) }),
  };
}
