import type { ProfileAnswerValue, ProfileFieldType, ProfileQuestionConfig } from '../api/console-types';

/**
 * Answer validation (docs/mymassfuture/profile-question-types.md section 3). The API's ProfileAnswerValidator gives the
 * same codes: both test suites run every case in Documents/docs/mymassfuture/profile-answer-cases.json.
 */
export type AnswerErrorCode =
  | 'required'
  | 'type'
  | 'tooShort'
  | 'tooLong'
  | 'pattern'
  | 'email'
  | 'phone'
  | 'wholeNumber'
  | 'min'
  | 'max'
  | 'step'
  | 'decimals'
  | 'wholeDollars'
  | 'year'
  | 'date'
  | 'datePast'
  | 'dateFuture'
  | 'choice'
  | 'minSelections'
  | 'maxSelections'
  | 'maxItems'
  | 'mustBeChecked'
  | 'signature'
  | 'address.line1'
  | 'address.city'
  | 'address.state'
  | 'address.postalCode'
  | 'matrix.cell'
  | 'matrix.locked'
  | 'matrix.row';

export interface ValidatedQuestion {
  fieldType: ProfileFieldType;
  config: ProfileQuestionConfig;
  /** The choice codes on offer (after allowedChoices); choice types only. */
  choices?: readonly string[] | null;
}

export interface ValidationContext {
  required: boolean;
  facts: Readonly<Record<string, unknown>>;
  /** Today in Eastern Time, yyyy-MM-dd. */
  today: string;
}

/** Every state and DC: the Address default (profile-question-types.md section 2). */
export const US_STATES = [
  'AL',
  'AK',
  'AZ',
  'AR',
  'CA',
  'CO',
  'CT',
  'DE',
  'DC',
  'FL',
  'GA',
  'HI',
  'ID',
  'IL',
  'IN',
  'IA',
  'KS',
  'KY',
  'LA',
  'ME',
  'MD',
  'MA',
  'MI',
  'MN',
  'MS',
  'MO',
  'MT',
  'NE',
  'NV',
  'NH',
  'NJ',
  'NM',
  'NY',
  'NC',
  'ND',
  'OH',
  'OK',
  'OR',
  'PA',
  'RI',
  'SC',
  'SD',
  'TN',
  'TX',
  'UT',
  'VT',
  'VA',
  'WA',
  'WV',
  'WI',
  'WY',
] as const;

export const TEXT_LIMITS = {
  shortTextMax: 200,
  longTextMax: 4000,
  emailMax: 254,
  signatureMax: 200,
  hiddenMax: 500,
  addressLineMax: 100,
  cityMax: 60,
  yearMin: 1900,
  yearMax: 2100,
  defaultDecimals: 2,
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_US = /^\+1[2-9]\d{2}[2-9]\d{6}$/;
const PHONE_ANY = /^\+[1-9]\d{7,14}$/;
const ZIP5 = /^\d{5}$/;
const ZIP9 = /^\d{5}(-\d{4})?$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const EPSILON = 1e-9;

const NEVER_VALIDATED: ReadonlySet<ProfileFieldType> = new Set(['Content', 'Display', 'Calculation', 'Reference']);
const STRING_TYPES: ReadonlySet<ProfileFieldType> = new Set([
  'ShortText',
  'LongText',
  'Email',
  'Phone',
  'Signature',
  'Hidden',
  'Date',
  'SingleChoice',
  'File',
]);
const NUMBER_TYPES: ReadonlySet<ProfileFieldType> = new Set(['Number', 'Decimal', 'Currency', 'Year']);
const LIST_TYPES: ReadonlySet<ProfileFieldType> = new Set(['MultiChoice', 'Ranking']);

/** A real calendar date in yyyy-MM-dd. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const ADDRESS_PARTS = ['line1', 'line2', 'city', 'state', 'postalCode'] as const;

function isBlank(fieldType: ProfileFieldType, value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (fieldType === 'Toggle') return false;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (fieldType === 'Address' && isObject(value)) return ADDRESS_PARTS.every((part) => trimmed(value[part]) === '');
  if (fieldType === 'Matrix' && isObject(value)) {
    return Object.values(value).every((cells) => !Array.isArray(cells) || cells.length === 0);
  }
  return false;
}

function hasRightType(fieldType: ProfileFieldType, value: unknown): boolean {
  if (STRING_TYPES.has(fieldType)) return typeof value === 'string';
  if (NUMBER_TYPES.has(fieldType)) return typeof value === 'number' && Number.isFinite(value);
  if (fieldType === 'YesNo' || fieldType === 'Toggle') return typeof value === 'boolean';
  if (LIST_TYPES.has(fieldType)) return Array.isArray(value) && value.every((item) => typeof item === 'string');
  if (fieldType === 'Address') {
    return isObject(value) && ADDRESS_PARTS.every((part) => value[part] == null || typeof value[part] === 'string');
  }
  if (fieldType === 'Matrix') {
    return (
      isObject(value) &&
      Object.values(value).every((cells) => Array.isArray(cells) && cells.every((cell) => typeof cell === 'string'))
    );
  }
  return true;
}

/** More decimal places than allowed: |v·10^d − round(v·10^d)| > 1e-9. */
const tooManyPlaces = (value: number, places: number) => {
  const scaled = value * 10 ** places;
  return Math.abs(scaled - Math.round(scaled)) > EPSILON;
};

const normalizeName = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** The whole value must match the pattern; a pattern that does not compile fails the value. */
function matchesPattern(pattern: string, value: string): boolean {
  try {
    return new RegExp(`^(?:${pattern})$`).test(value);
  } catch {
    return false;
  }
}

function rangeCodes(value: number, config: ProfileQuestionConfig, min = config.min): AnswerErrorCode[] {
  const codes: AnswerErrorCode[] = [];
  if (min !== undefined && value < min) codes.push('min');
  if (config.max !== undefined && value > config.max) codes.push('max');
  return codes;
}

function choiceCodes(items: readonly string[], choices: readonly string[] | null | undefined): AnswerErrorCode[] {
  const offered = new Set(choices ?? []);
  const unique = new Set(items);
  return unique.size !== items.length || items.some((item) => !offered.has(item)) ? ['choice'] : [];
}

function textCodes(value: string, config: ProfileQuestionConfig, defaultMax: number): AnswerErrorCode[] {
  const codes: AnswerErrorCode[] = [];
  if (config.minLength !== undefined && value.length < config.minLength) codes.push('tooShort');
  if (value.length > (config.maxLength ?? defaultMax)) codes.push('tooLong');
  return codes;
}

function dateCodes(value: string, config: ProfileQuestionConfig, today: string): AnswerErrorCode[] {
  if (!isIsoDate(value)) return ['date'];
  const codes: AnswerErrorCode[] = [];
  if (config.minDate && value < config.minDate) codes.push('min');
  if (config.maxDate && value > config.maxDate) codes.push('max');
  const rule = config.dateRule ?? 'any';
  if ((rule === 'past' && value >= today) || (rule === 'pastOrToday' && value > today)) codes.push('datePast');
  if ((rule === 'future' && value <= today) || (rule === 'todayOrFuture' && value < today)) codes.push('dateFuture');
  return codes;
}

function addressCodes(value: Record<string, unknown>, config: ProfileQuestionConfig): AnswerErrorCode[] {
  const codes: AnswerErrorCode[] = [];
  const [line1 = '', line2 = '', city = '', state = '', postal = ''] = ADDRESS_PARTS.map((part) =>
    trimmed(value[part]),
  );
  if (!line1) codes.push('address.line1');
  if (
    line1.length > TEXT_LIMITS.addressLineMax ||
    line2.length > TEXT_LIMITS.addressLineMax ||
    city.length > TEXT_LIMITS.cityMax
  ) {
    codes.push('tooLong');
  }
  if (!city) codes.push('address.city');
  const states: readonly string[] = config.allowedStates?.length ? config.allowedStates : US_STATES;
  if (!state || !states.includes(state)) codes.push('address.state');
  const zip = (config.zipFormat ?? 'zip5or9') === 'zip5' ? ZIP5 : ZIP9;
  if (!postal || !zip.test(postal)) codes.push('address.postalCode');
  return codes;
}

function matrixCodes(value: Record<string, unknown>, config: ProfileQuestionConfig): AnswerErrorCode[] {
  const rows = new Set((config.rows ?? []).map((row) => row.code));
  const columns = new Set((config.columns ?? []).map((column) => column.code));
  const locked = new Set(config.lockedCells ?? []);
  const chosen = Object.entries(value).map(([row, cells]) => [row, cells as string[]] as const);
  const codes: AnswerErrorCode[] = [];
  if (
    chosen.some(
      ([row, cells]) =>
        !rows.has(row) || new Set(cells).size !== cells.length || cells.some((cell) => !columns.has(cell)),
    )
  ) {
    codes.push('matrix.cell');
  }
  if (chosen.some(([row, cells]) => cells.some((cell) => locked.has(`${row}:${cell}`)))) codes.push('matrix.locked');
  const oneTooMany = config.multiplePerRow === false && chosen.some(([, cells]) => cells.length > 1);
  const emptyRow =
    config.requireEveryRow === true && [...rows].some((row) => !(value[row] as string[] | undefined)?.length);
  if (oneTooMany || emptyRow) codes.push('matrix.row');
  return codes;
}

/** The error codes for one answer, in the spec's order; an empty list means the answer is valid. */
export function validateAnswer(
  question: ValidatedQuestion,
  value: ProfileAnswerValue | undefined,
  context: ValidationContext,
): AnswerErrorCode[] {
  const { fieldType, config } = question;
  if (NEVER_VALIDATED.has(fieldType)) return [];
  const required = context.required && fieldType !== 'Hidden';

  if (fieldType === 'Acknowledgement') {
    if (value !== null && value !== undefined && typeof value !== 'boolean') return ['type'];
    return value === true || !required ? [] : ['mustBeChecked'];
  }
  if (isBlank(fieldType, value)) return required ? ['required'] : [];
  if (!hasRightType(fieldType, value)) return ['type'];

  const text = typeof value === 'string' ? value.trim() : '';
  const number = typeof value === 'number' ? value : 0;
  switch (fieldType) {
    case 'ShortText': {
      const codes = textCodes(text, config, TEXT_LIMITS.shortTextMax);
      if (config.pattern && !matchesPattern(config.pattern, text)) codes.push('pattern');
      return codes;
    }
    case 'LongText':
      return textCodes(text, config, TEXT_LIMITS.longTextMax);
    case 'Email':
      return [
        ...(text.length > TEXT_LIMITS.emailMax ? (['tooLong'] as const) : []),
        ...(EMAIL.test(text) ? [] : (['email'] as const)),
      ];
    case 'Phone':
      return ((config.phoneCountry ?? 'US') === 'US' ? PHONE_US : PHONE_ANY).test(text) ? [] : ['phone'];
    case 'Number': {
      const codes: AnswerErrorCode[] = Number.isInteger(number) ? [] : ['wholeNumber'];
      codes.push(...rangeCodes(number, config));
      if (
        config.step !== undefined &&
        config.step > 0 &&
        Math.abs((number - (config.min ?? 0)) % config.step) > EPSILON
      ) {
        codes.push('step');
      }
      return codes;
    }
    case 'Decimal':
      return [
        ...(tooManyPlaces(number, config.decimals ?? TEXT_LIMITS.defaultDecimals) ? (['decimals'] as const) : []),
        ...rangeCodes(number, config),
      ];
    case 'Currency': {
      const codes: AnswerErrorCode[] = [];
      if (!config.allowCents && !Number.isInteger(number)) codes.push('wholeDollars');
      if (config.allowCents && tooManyPlaces(number, 2)) codes.push('decimals');
      return [...codes, ...rangeCodes(number, config, config.min ?? 0)];
    }
    case 'Year':
      return [
        ...(Number.isInteger(number) ? [] : (['wholeNumber'] as const)),
        ...(number < TEXT_LIMITS.yearMin || number > TEXT_LIMITS.yearMax ? (['year'] as const) : []),
        ...rangeCodes(number, config),
      ];
    case 'Date':
      return dateCodes(text, config, context.today);
    case 'SingleChoice':
      return choiceCodes([text], question.choices);
    case 'MultiChoice': {
      const items = value as string[];
      const codes = choiceCodes(items, question.choices);
      if (config.minSelections !== undefined && items.length < config.minSelections) codes.push('minSelections');
      if (config.maxSelections !== undefined && items.length > config.maxSelections) codes.push('maxSelections');
      return codes;
    }
    case 'Ranking': {
      const items = value as string[];
      const codes = choiceCodes(items, question.choices);
      if (config.maxItems !== undefined && items.length > config.maxItems) codes.push('maxItems');
      return codes;
    }
    case 'Signature': {
      const codes: AnswerErrorCode[] = text.length > TEXT_LIMITS.signatureMax ? ['tooLong'] : [];
      const name = context.facts[config.matchFact ?? 'student.fullName'];
      if (typeof name !== 'string' || !name.trim() || normalizeName(name) !== normalizeName(text))
        codes.push('signature');
      return codes;
    }
    case 'Hidden':
      return text.length > TEXT_LIMITS.hiddenMax ? ['tooLong'] : [];
    case 'Address':
      return addressCodes(value as Record<string, unknown>, config);
    case 'Matrix':
      return matrixCodes(value as Record<string, unknown>, config);
    default:
      return [];
  }
}
