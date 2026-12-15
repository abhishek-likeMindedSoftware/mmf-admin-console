import { z } from 'zod';

// The offer file layout v1 (03-business-rules.md section 5), in the order the file and the Fix form show the columns.
// Mirrors OfferFileLayout and OfferFileValidator in the API; the API checks every fixed row again and is the authority.
export const OFFER_FILE_COLUMNS = [
  'sasid',
  'institution_code',
  'program_code',
  'term_code',
  'offer_type',
  'additional_step_note',
  'tuition',
  'mandatory_fees',
  'housing',
  'meals',
  'books_supplies',
  'transportation',
  'personal',
  'pell',
  'massgrant_plus',
  'institutional_grant',
  'other_grant_name',
  'other_grant_amount',
] as const;

export type OfferFileColumn = (typeof OFFER_FILE_COLUMNS)[number];

export const OFFER_FILE_COLUMN_LABELS: Record<OfferFileColumn, string> = {
  sasid: 'SASID',
  institution_code: 'Institution code',
  program_code: 'Program code',
  term_code: 'Term code',
  offer_type: 'Offer type',
  additional_step_note: 'Additional step note',
  tuition: 'Tuition',
  mandatory_fees: 'Mandatory fees',
  housing: 'Housing',
  meals: 'Meals',
  books_supplies: 'Books and supplies',
  transportation: 'Transportation',
  personal: 'Personal',
  pell: 'Pell',
  massgrant_plus: 'MASSGrant Plus',
  institutional_grant: 'Institutional grant',
  other_grant_name: 'Other grant name',
  other_grant_amount: 'Other grant amount',
};

const MONEY_COLUMNS = new Set<OfferFileColumn>([
  'tuition',
  'mandatory_fees',
  'housing',
  'meals',
  'books_supplies',
  'transportation',
  'personal',
  'pell',
  'massgrant_plus',
  'institutional_grant',
  'other_grant_amount',
]);

export const isMoneyColumn = (column: OfferFileColumn) => MONEY_COLUMNS.has(column);

/** The API's longest fixed value (OfferFileService.MaxFixValueLength). */
export const FIX_VALUE_MAX = 500;
/** The upload limits (OfferFileLayout.MaxBytes and Extension). */
export const OFFER_FILE_MAX_BYTES = 20 * 1024 * 1024;
export const OFFER_FILE_EXTENSION = '.csv';

const WHOLE_DOLLARS = /^\d+$/;

const value = z.string().trim().max(FIX_VALUE_MAX, `Use ${String(FIX_VALUE_MAX)} characters or fewer.`);
const money = value.refine((text) => text === '' || WHOLE_DOLLARS.test(text), 'Enter whole dollars, digits only.');

export const fixRecordSchema = z.object(
  Object.fromEntries(OFFER_FILE_COLUMNS.map((column) => [column, isMoneyColumn(column) ? money : value])) as Record<
    OfferFileColumn,
    typeof value
  >,
);
export type FixRecordForm = z.infer<typeof fixRecordSchema>;

/** The form's starting values: every layout column, empty when the row did not have it. */
export function fixFormValues(rawData: Record<string, string>): FixRecordForm {
  const byName = new Map(Object.entries(rawData).map(([key, text]) => [key.toLowerCase(), text]));
  return Object.fromEntries(OFFER_FILE_COLUMNS.map((column) => [column, byName.get(column) ?? ''])) as FixRecordForm;
}

/** Why a chosen file cannot be uploaded, or null when it can (the API checks again). */
export function uploadProblem(file: File | null | undefined): string | null {
  if (!file) return 'Choose a CSV file.';
  if (!file.name.toLowerCase().endsWith(OFFER_FILE_EXTENSION)) return 'Upload a CSV file.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > OFFER_FILE_MAX_BYTES) return 'The file is larger than 20 MB.';
  return null;
}
