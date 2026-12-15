import type { ProfileFieldType, ProfileQuestionConfig } from '../api/console-types';
import { calculationReferences, parseCalculation } from './calculate';
import { isIsoDate, TEXT_LIMITS, US_STATES } from './validate';

/**
 * Question settings (docs/mymassfuture/profile-question-types.md section 2): which keys each type keeps, and the
 * checks the API runs when a question is saved. Errors are keyed `config.<key>` as in the API's VALIDATION_FAILED.
 */
export const CONFIG_KEYS: Readonly<Record<ProfileFieldType, readonly (keyof ProfileQuestionConfig)[]>> = {
  ShortText: ['minLength', 'maxLength', 'pattern', 'patternMessage'],
  LongText: ['minLength', 'maxLength'],
  Email: ['unique'],
  Phone: ['phoneCountry'],
  Number: ['min', 'max', 'step'],
  Decimal: ['min', 'max', 'decimals'],
  Currency: ['min', 'max', 'allowCents'],
  Date: ['minDate', 'maxDate', 'dateRule'],
  Year: ['min', 'max'],
  YesNo: [],
  Toggle: [],
  SingleChoice: ['display', 'allowedChoices'],
  MultiChoice: ['allowedChoices', 'minSelections', 'maxSelections'],
  Ranking: ['allowedChoices', 'maxItems'],
  Acknowledgement: ['statement'],
  Signature: ['statement', 'matchFact'],
  File: ['acceptedFileTypes', 'maxSizeMb'],
  Address: ['allowedStates', 'zipFormat'],
  Matrix: ['rows', 'columns', 'multiplePerRow', 'requireEveryRow', 'lockedCells'],
  Content: ['markdown'],
  Display: ['source'],
  Reference: ['referenceKey'],
  Calculation: ['expression', 'resultType', 'storeResult', 'decimals'],
  Hidden: ['defaultValue'],
};

/** Every question type, in the type picker's order. */
export const PROFILE_FIELD_TYPES = Object.keys(CONFIG_KEYS) as [ProfileFieldType, ...ProfileFieldType[]];

export const CONFIG_LIMITS = {
  shortTextLengthMax: 500,
  patternMax: 200,
  patternMessageMax: 200,
  decimalsMax: 4,
  selectionsMax: 50,
  maxItemsMax: 50,
  maxSizeMbMax: 25,
  defaultMaxSizeMb: 10,
  matrixRowsMax: 20,
  matrixColumnsMax: 10,
  matrixLabelMax: 100,
  statementMax: 2000,
  expressionMax: 1000,
  defaultValueMax: 500,
  markdownMax: 4000,
} as const;

/** The program setting's default; the console sends the live list when it has it. */
export const DEFAULT_UPLOAD_TYPES = ['pdf', 'jpg', 'jpeg', 'png'] as const;

/** Facts a Display may show and a Calculation may read (section 5), besides `answer:<questionKey>`. */
export const KNOWN_FACTS = [
  'student.isUnder18',
  'student.graduationYear',
  'student.state',
  'student.firstName',
  'student.lastName',
  'student.fullName',
  'student.dateOfBirth',
  'student.highSchool',
  'guardian.fullName',
  'claim.institutionCode',
  'claim.housingInterest',
] as const;

/** Types that hold no answer of their own: a Reference cannot point at them. */
export const NO_ANSWER_TYPES: ReadonlySet<ProfileFieldType> = new Set([
  'Content',
  'Display',
  'Reference',
  'Calculation',
  'Hidden',
]);

const MATRIX_CODE = /^[a-z0-9_]{1,40}$/;
const ANSWER_PREFIX = 'answer:';

/** The settings the type keeps; every other key is dropped, as the API does. */
export function normalizeConfig(fieldType: ProfileFieldType, config: ProfileQuestionConfig): ProfileQuestionConfig {
  const kept: Record<string, unknown> = {};
  for (const key of CONFIG_KEYS[fieldType]) {
    // Stored JSON may hold null for a setting that is not set.
    const value: unknown = config[key];
    if (value !== undefined && value !== null && value !== '') kept[key] = value;
  }
  return kept;
}

/** Another question in the bank, as the checks need it. */
export interface ConfigQuestionRef {
  questionKey: string;
  fieldType: ProfileFieldType;
  boundField: string | null;
  isActive: boolean;
  config: ProfileQuestionConfig;
}

export interface ConfigContext {
  /** The question being saved. */
  questionKey: string;
  /** The codes in its choice category (choice types only). */
  choiceCodes: readonly string[] | null;
  /** Every question in the bank (the one being saved may be in it; it is skipped). */
  questions: readonly ConfigQuestionRef[];
  /** The AllowedUploadTypes setting. */
  uploadTypes?: readonly string[];
}

const isInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
const isNum = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function patternCompiles(pattern: string): boolean {
  try {
    new RegExp(pattern, 'u');
    return true;
  } catch {
    return false;
  }
}

/** Whether a Calculation at `start` reaches itself through other Calculations. */
function hasCycle(start: string, expressionOf: (key: string) => string | undefined): boolean {
  const seen = new Set<string>();
  const stack = [start];
  let first = true;
  while (stack.length) {
    const key = stack.pop() as string;
    if (!first && key === start) return true;
    first = false;
    if (seen.has(key)) continue;
    seen.add(key);
    const expression = expressionOf(key);
    if (expression) stack.push(...calculationReferences(expression).filter((name) => !name.includes('.')));
  }
  return false;
}

/** The checks the API runs on a question's settings when it is saved. Empty when the settings are fine. */
export function validateConfig(
  fieldType: ProfileFieldType,
  rawConfig: ProfileQuestionConfig,
  context: ConfigContext,
): Record<string, string> {
  const config = normalizeConfig(fieldType, rawConfig);
  const errors: Record<string, string> = {};
  const fail = (key: keyof ProfileQuestionConfig, message: string) => {
    errors[`config.${key}`] ??= message;
  };
  const others = context.questions.filter((item) => item.questionKey !== context.questionKey);
  const byKey = new Map(others.map((item) => [item.questionKey, item]));

  const range = (
    minKey: keyof ProfileQuestionConfig,
    maxKey: keyof ProfileQuestionConfig,
    low: number,
    high: number,
    whole: boolean,
  ) => {
    const min = config[minKey];
    const max = config[maxKey];
    for (const [key, value] of [
      [minKey, min],
      [maxKey, max],
    ] as const) {
      if (value === undefined) continue;
      if (!(whole ? isInt(value) : isNum(value)) || (value as number) < low || (value as number) > high) {
        fail(key, `Enter ${whole ? 'a whole number' : 'a number'} from ${String(low)} to ${String(high)}.`);
      }
    }
    if (isNum(min) && isNum(max) && min > max) fail(maxKey, 'The maximum cannot be less than the minimum.');
  };

  switch (fieldType) {
    case 'ShortText':
    case 'LongText': {
      const limit = fieldType === 'ShortText' ? CONFIG_LIMITS.shortTextLengthMax : TEXT_LIMITS.longTextMax;
      range('minLength', 'maxLength', 0, limit, true);
      if (config.maxLength === 0) fail('maxLength', `Enter a whole number from 1 to ${String(limit)}.`);
      if (config.pattern !== undefined) {
        if (config.pattern.length > CONFIG_LIMITS.patternMax)
          fail('pattern', `Use ${String(CONFIG_LIMITS.patternMax)} characters or fewer.`);
        else if (!patternCompiles(config.pattern)) fail('pattern', 'This pattern is not a valid regular expression.');
      }
      if (config.patternMessage !== undefined && config.patternMessage.length > CONFIG_LIMITS.patternMessageMax) {
        fail('patternMessage', `Use ${String(CONFIG_LIMITS.patternMessageMax)} characters or fewer.`);
      }
      break;
    }
    case 'Number':
      range('min', 'max', -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, false);
      if (config.step !== undefined && (!isInt(config.step) || config.step < 1))
        fail('step', 'Enter a whole number of 1 or more.');
      break;
    case 'Decimal':
    case 'Currency':
      range('min', 'max', -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, false);
      break;
    case 'Year':
      range('min', 'max', TEXT_LIMITS.yearMin, TEXT_LIMITS.yearMax, true);
      break;
    case 'Date':
      if (config.minDate !== undefined && !isIsoDate(config.minDate)) fail('minDate', 'Enter a real date.');
      if (config.maxDate !== undefined && !isIsoDate(config.maxDate)) fail('maxDate', 'Enter a real date.');
      if (isIsoDate(config.minDate) && isIsoDate(config.maxDate) && config.minDate > config.maxDate) {
        fail('maxDate', 'The latest date cannot be before the earliest date.');
      }
      break;
    case 'SingleChoice':
    case 'MultiChoice':
    case 'Ranking': {
      if (config.allowedChoices !== undefined) {
        if (config.allowedChoices.length === 0) fail('allowedChoices', 'Pick at least one choice, or offer them all.');
        else if (config.allowedChoices.some((code) => !(context.choiceCodes ?? []).includes(code))) {
          fail('allowedChoices', 'Every choice must be in the list.');
        }
      }
      if (fieldType === 'MultiChoice') range('minSelections', 'maxSelections', 0, CONFIG_LIMITS.selectionsMax, true);
      if (
        fieldType === 'Ranking' &&
        config.maxItems !== undefined &&
        (!isInt(config.maxItems) || config.maxItems < 1 || config.maxItems > CONFIG_LIMITS.maxItemsMax)
      ) {
        fail('maxItems', `Enter a whole number from 1 to ${String(CONFIG_LIMITS.maxItemsMax)}.`);
      }
      break;
    }
    case 'File': {
      const allowed = context.uploadTypes ?? DEFAULT_UPLOAD_TYPES;
      if (config.acceptedFileTypes !== undefined) {
        if (config.acceptedFileTypes.length === 0) fail('acceptedFileTypes', 'Pick at least one file type.');
        else if (config.acceptedFileTypes.some((type) => !allowed.includes(type))) {
          fail('acceptedFileTypes', `Use only types the program allows: ${allowed.join(', ')}.`);
        }
      }
      if (
        config.maxSizeMb !== undefined &&
        (!isInt(config.maxSizeMb) || config.maxSizeMb < 1 || config.maxSizeMb > CONFIG_LIMITS.maxSizeMbMax)
      ) {
        fail('maxSizeMb', `Enter a whole number from 1 to ${String(CONFIG_LIMITS.maxSizeMbMax)}.`);
      }
      break;
    }
    case 'Address':
      if (config.allowedStates !== undefined) {
        if (config.allowedStates.length === 0) fail('allowedStates', 'Pick at least one state, or allow them all.');
        else if (config.allowedStates.some((state) => !(US_STATES as readonly string[]).includes(state))) {
          fail('allowedStates', 'Use two-letter US state codes.');
        }
      }
      break;
    case 'Matrix': {
      const list = (key: 'rows' | 'columns', max: number, noun: string) => {
        const items = config[key] ?? [];
        if (items.length === 0 || items.length > max) {
          fail(key, `Add 1 to ${String(max)} ${noun}s.`);
          return;
        }
        if (items.some((item) => !MATRIX_CODE.test(item.code)))
          fail(key, `Each ${noun} code uses lowercase letters, numbers and underscores (up to 40).`);
        else if (new Set(items.map((item) => item.code)).size !== items.length)
          fail(key, `Each ${noun} needs its own code.`);
        else if (items.some((item) => !item.label.trim() || item.label.length > CONFIG_LIMITS.matrixLabelMax)) {
          fail(key, `Each ${noun} needs a label of up to ${String(CONFIG_LIMITS.matrixLabelMax)} characters.`);
        }
      };
      list('rows', CONFIG_LIMITS.matrixRowsMax, 'row');
      list('columns', CONFIG_LIMITS.matrixColumnsMax, 'column');
      const rows = new Set((config.rows ?? []).map((item) => item.code));
      const columns = new Set((config.columns ?? []).map((item) => item.code));
      if (
        (config.lockedCells ?? []).some((cell) => {
          const [row, column, extra] = cell.split(':');
          return extra !== undefined || !rows.has(row ?? '') || !columns.has(column ?? '');
        })
      ) {
        fail('lockedCells', 'Every locked cell must be in the table.');
      }
      break;
    }
    case 'Acknowledgement':
    case 'Signature':
      if (fieldType === 'Acknowledgement' && !config.statement?.trim())
        fail('statement', 'Enter the statement people agree to.');
      if (config.statement !== undefined && config.statement.length > CONFIG_LIMITS.statementMax) {
        fail('statement', `Use ${String(CONFIG_LIMITS.statementMax)} characters or fewer.`);
      }
      break;
    case 'Content':
      if (!config.markdown?.trim()) fail('markdown', 'Enter the text to show.');
      else if (config.markdown.length > CONFIG_LIMITS.markdownMax)
        fail('markdown', `Use ${String(CONFIG_LIMITS.markdownMax)} characters or fewer.`);
      break;
    case 'Display': {
      const source = config.source ?? '';
      const answerKey = source.startsWith(ANSWER_PREFIX) ? source.slice(ANSWER_PREFIX.length) : null;
      if (!source) fail('source', 'Choose what to show.');
      else if (answerKey !== null ? !byKey.has(answerKey) : !(KNOWN_FACTS as readonly string[]).includes(source)) {
        fail('source', 'Choose a known fact or an existing question.');
      }
      break;
    }
    case 'Reference': {
      const target = config.referenceKey ? byKey.get(config.referenceKey) : undefined;
      if (!config.referenceKey) fail('referenceKey', 'Choose the question to show again.');
      else if (config.referenceKey === context.questionKey) fail('referenceKey', 'A question cannot show itself.');
      else if (!target || !target.isActive || target.boundField || NO_ANSWER_TYPES.has(target.fieldType)) {
        fail('referenceKey', 'Choose an active question that holds its own answer and is not a record field.');
      }
      break;
    }
    case 'Calculation': {
      const expression = config.expression ?? '';
      if (!expression.trim()) fail('expression', 'Enter the calculation.');
      else if (expression.length > CONFIG_LIMITS.expressionMax)
        fail('expression', `Use ${String(CONFIG_LIMITS.expressionMax)} characters or fewer.`);
      else {
        const parsed = parseCalculation(expression);
        if (!parsed.ok) fail('expression', parsed.error);
        else {
          const unknown = calculationReferences(expression).filter((name) =>
            name.includes('.')
              ? !(KNOWN_FACTS as readonly string[]).includes(name)
              : name !== context.questionKey && !byKey.has(name),
          );
          if (calculationReferences(expression).includes(context.questionKey))
            fail('expression', 'A calculation cannot use its own result.');
          else if (unknown.length)
            fail('expression', `Unknown names: ${unknown.map((name) => `{${name}}`).join(', ')}.`);
          else {
            const expressionOf = (key: string) =>
              key === context.questionKey
                ? expression
                : byKey.get(key)?.fieldType === 'Calculation'
                  ? byKey.get(key)?.config.expression
                  : undefined;
            if (hasCycle(context.questionKey, expressionOf))
              fail('expression', 'Calculations cannot depend on each other in a circle.');
          }
        }
      }
      if (!config.resultType) fail('resultType', 'Choose the kind of result.');
      break;
    }
    case 'Hidden':
      if (config.defaultValue !== undefined && config.defaultValue.length > CONFIG_LIMITS.defaultValueMax) {
        fail('defaultValue', `Use ${String(CONFIG_LIMITS.defaultValueMax)} characters or fewer.`);
      }
      break;
    default:
      break;
  }
  if (CONFIG_KEYS[fieldType].includes('decimals') && config.decimals !== undefined) {
    if (!isInt(config.decimals) || config.decimals < 0 || config.decimals > CONFIG_LIMITS.decimalsMax) {
      fail('decimals', `Enter a whole number from 0 to ${String(CONFIG_LIMITS.decimalsMax)}.`);
    }
  }
  return errors;
}
