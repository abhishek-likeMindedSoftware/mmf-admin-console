import { type ConfigQuestionRef, PROFILE_FIELD_TYPES, reasonSchema, validateConfig } from '@mmf/shared';
import { z } from 'zod';
import { isChoiceType } from './labels';
import { configFrom } from './questionConfig';

// The same limits as the API (02-data-model.md section 12).
export const CODE_MAX = 40;
export const KEY_MAX = 60;
export const NAME_MAX = 150;
export const LABEL_MAX = 200;
export const TEXT_MAX = 500;
export const PLACEHOLDER_MAX = 100;
export const MAX_ENTRIES_LIMIT = 20;

const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
const keyMessage = 'Start with a letter; use lowercase letters, numbers and underscores.';

const key = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .max(max, `Use ${String(max)} characters or fewer.`)
    .regex(KEY_PATTERN, keyMessage);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${String(max)} characters or fewer.`);

export const templateSchema = z.object({
  code: key(CODE_MAX, 'code'),
  name: z
    .string()
    .trim()
    .min(1, 'Enter the name.')
    .max(NAME_MAX, `Use ${String(NAME_MAX)} characters or fewer.`),
  description: optionalText(TEXT_MAX),
  purpose: z.enum(['Profile', 'ClaimQuestions']),
  audience: z.enum(['Student', 'Guardian']),
  termCode: z.string(),
  institutionCode: z.string(),
  copyFromId: z.string(),
});
export type TemplateForm = z.infer<typeof templateSchema>;

/** Entries are optional numbers held as text in the form; empty means no limit. */
const entries = z
  .string()
  .trim()
  .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) <= MAX_ENTRIES_LIMIT), {
    error: `Enter a whole number up to ${String(MAX_ENTRIES_LIMIT)}.`,
  });

const sectionWords = z.object({ title: optionalText(NAME_MAX), description: optionalText(TEXT_MAX) });
const questionWords = z.object({
  label: optionalText(LABEL_MAX),
  helpText: optionalText(TEXT_MAX),
  placeholder: optionalText(PLACEHOLDER_MAX),
});

/** Wording per language; a language left empty falls back to English. */
const translations = <T extends z.ZodType>(words: T) => z.object({ es: words, zh: words, ar: words, ru: words });

export const sectionSchema = z
  .object({
    sectionKey: key(KEY_MAX, 'key'),
    title: z
      .string()
      .trim()
      .min(1, 'Enter the title.')
      .max(NAME_MAX, `Use ${String(NAME_MAX)} characters or fewer.`),
    description: optionalText(TEXT_MAX),
    isRepeatable: z.boolean(),
    minEntries: entries,
    maxEntries: entries,
    isActive: z.boolean(),
    translations: translations(sectionWords),
    reason: reasonSchema,
  })
  .refine(
    (value) =>
      !value.isRepeatable ||
      value.minEntries === '' ||
      value.maxEntries === '' ||
      Number(value.minEntries) <= Number(value.maxEntries),
    { error: 'The minimum cannot be more than the maximum.', path: ['maxEntries'] },
  );
export type SectionForm = z.infer<typeof sectionSchema>;

/** A number typed into a settings box; empty means "not set". */
const numberText = z
  .string()
  .trim()
  .refine((value) => value === '' || Number.isFinite(Number(value)), { error: 'Enter a number.' });

const matrixOptions = z.array(z.object({ code: z.string().trim(), label: z.string().trim() }));

/** Every setting a question type may have (profile-question-types.md section 2), held as the form edits them. */
export const settingsSchema = z.object({
  minLength: numberText,
  maxLength: numberText,
  pattern: z.string(),
  patternMessage: optionalText(TEXT_MAX),
  min: numberText,
  max: numberText,
  step: numberText,
  decimals: numberText,
  allowCents: z.boolean(),
  minDate: z.string(),
  maxDate: z.string(),
  dateRule: z.enum(['any', 'past', 'pastOrToday', 'future', 'todayOrFuture']),
  unique: z.boolean(),
  phoneCountry: z.enum(['US', 'any']),
  display: z.enum(['auto', 'radio', 'dropdown']),
  limitChoices: z.boolean(),
  allowedChoices: z.array(z.string()),
  minSelections: numberText,
  maxSelections: numberText,
  maxItems: numberText,
  acceptedFileTypes: z.array(z.string()),
  maxSizeMb: numberText,
  limitStates: z.boolean(),
  allowedStates: z.array(z.string()),
  zipFormat: z.enum(['zip5', 'zip5or9']),
  rows: matrixOptions,
  columns: matrixOptions,
  multiplePerRow: z.boolean(),
  requireEveryRow: z.boolean(),
  lockedCells: z.array(z.string()),
  matchFact: z.enum(['', 'student.fullName', 'guardian.fullName']),
  source: z.string(),
  referenceKey: z.string(),
  expression: z.string(),
  resultType: z.enum(['', 'number', 'currency', 'text', 'boolean', 'date']),
  storeResult: z.boolean(),
  defaultValue: z.string(),
});
export type SettingsForm = z.infer<typeof settingsSchema>;

/** What the settings checks need from outside the form: the bank, the choice lists and the upload types. */
export interface QuestionSchemaContext {
  questions: readonly ConfigQuestionRef[];
  choiceCodesOf: (category: string) => readonly string[] | null;
  uploadTypes?: readonly string[];
}

const baseQuestionSchema = z.object({
  questionKey: key(KEY_MAX, 'key'),
  label: z
    .string()
    .trim()
    .min(1, 'Enter the question.')
    .max(LABEL_MAX, `Use ${String(LABEL_MAX)} characters or fewer.`),
  helpText: optionalText(TEXT_MAX),
  placeholder: optionalText(PLACEHOLDER_MAX),
  fieldType: z.enum(PROFILE_FIELD_TYPES),
  choiceCategory: z.string(),
  /** Acknowledgement and Signature statement, or Content text. */
  statement: z.string().trim(),
  settings: settingsSchema,
  includeInDelivery: z.boolean(),
  isRequired: z.boolean(),
  isActive: z.boolean(),
  translations: translations(questionWords),
  reason: reasonSchema,
});
export type QuestionForm = z.infer<typeof baseQuestionSchema>;

/**
 * The question form's schema. The settings run the same checks as the API (`validateConfig`), reading the bank and the
 * choice lists through `context` so the schema can be made once while the lookups load.
 */
export const questionSchemaFor = (context: () => QuestionSchemaContext) =>
  baseQuestionSchema.superRefine((value, issues) => {
    if (isChoiceType(value.fieldType) && value.choiceCategory === '') {
      issues.addIssue({ code: 'custom', message: 'Choose the list of choices.', path: ['choiceCategory'] });
    }
    const { questions, choiceCodesOf, uploadTypes } = context();
    const errors = validateConfig(value.fieldType, configFrom(value), {
      questionKey: value.questionKey,
      choiceCodes: value.choiceCategory ? choiceCodesOf(value.choiceCategory) : null,
      questions,
      uploadTypes,
    });
    for (const [errorKey, message] of Object.entries(errors)) {
      const setting = errorKey.replace(/^config\./, '');
      const path = setting === 'statement' || setting === 'markdown' ? ['statement'] : ['settings', setting];
      issues.addIssue({ code: 'custom', message, path });
    }
  });

export const reasonFormSchema = z.object({ reason: reasonSchema });
export type ReasonForm = z.infer<typeof reasonFormSchema>;
