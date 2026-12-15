import { isApiError, normalizeConfig, type ProfileFieldType, type ProfileQuestionConfig } from '@mmf/shared';
import type { UseFormReturn } from 'react-hook-form';
import type { QuestionForm, SettingsForm } from './schemas';

const text = (value: number | undefined) => (value === undefined ? '' : String(value));
const numberOf = (value: string) => (value.trim() === '' ? undefined : Number(value));
const textOf = (value: string) => (value.trim() === '' ? undefined : value.trim());

/** The settings boxes for a question's config; unset settings are empty boxes or their documented default. */
export function settingsFrom(config: ProfileQuestionConfig | undefined): SettingsForm {
  const c = config ?? {};
  return {
    minLength: text(c.minLength),
    maxLength: text(c.maxLength),
    pattern: c.pattern ?? '',
    patternMessage: c.patternMessage ?? '',
    min: text(c.min),
    max: text(c.max),
    step: text(c.step),
    decimals: text(c.decimals),
    allowCents: c.allowCents ?? false,
    minDate: c.minDate ?? '',
    maxDate: c.maxDate ?? '',
    dateRule: c.dateRule ?? 'any',
    unique: c.unique ?? false,
    phoneCountry: c.phoneCountry ?? 'US',
    display: c.display ?? 'auto',
    limitChoices: c.allowedChoices !== undefined,
    allowedChoices: c.allowedChoices ?? [],
    minSelections: text(c.minSelections),
    maxSelections: text(c.maxSelections),
    maxItems: text(c.maxItems),
    acceptedFileTypes: c.acceptedFileTypes ?? [],
    maxSizeMb: text(c.maxSizeMb),
    limitStates: c.allowedStates !== undefined,
    allowedStates: c.allowedStates ?? [],
    zipFormat: c.zipFormat ?? 'zip5or9',
    rows: c.rows ?? [],
    columns: c.columns ?? [],
    multiplePerRow: c.multiplePerRow ?? true,
    requireEveryRow: c.requireEveryRow ?? false,
    lockedCells: c.lockedCells ?? [],
    matchFact: c.matchFact ?? '',
    source: c.source ?? '',
    referenceKey: c.referenceKey ?? '',
    expression: c.expression ?? '',
    resultType: c.resultType ?? '',
    storeResult: c.storeResult ?? false,
    defaultValue: c.defaultValue ?? '',
  };
}

/**
 * The config the API receives: only the keys the type keeps, defaults left out (so the API applies its own), and the
 * statement box sent as `statement` or, for Content, `markdown`.
 */
export function configFrom(values: Pick<QuestionForm, 'fieldType' | 'statement' | 'settings'>): ProfileQuestionConfig {
  const s = values.settings;
  const type: ProfileFieldType = values.fieldType;
  const config: ProfileQuestionConfig = {
    minLength: numberOf(s.minLength),
    maxLength: numberOf(s.maxLength),
    pattern: textOf(s.pattern),
    patternMessage: textOf(s.patternMessage),
    min: numberOf(s.min),
    max: numberOf(s.max),
    step: numberOf(s.step),
    decimals: numberOf(s.decimals),
    allowCents: s.allowCents || undefined,
    minDate: textOf(s.minDate),
    maxDate: textOf(s.maxDate),
    dateRule: s.dateRule === 'any' ? undefined : s.dateRule,
    unique: s.unique || undefined,
    phoneCountry: s.phoneCountry === 'US' ? undefined : s.phoneCountry,
    display: s.display === 'auto' ? undefined : s.display,
    allowedChoices: s.limitChoices ? s.allowedChoices : undefined,
    minSelections: numberOf(s.minSelections),
    maxSelections: numberOf(s.maxSelections),
    maxItems: numberOf(s.maxItems),
    acceptedFileTypes: s.acceptedFileTypes.length ? s.acceptedFileTypes : undefined,
    maxSizeMb: numberOf(s.maxSizeMb),
    allowedStates: s.limitStates ? s.allowedStates : undefined,
    zipFormat: s.zipFormat === 'zip5or9' ? undefined : s.zipFormat,
    rows: type === 'Matrix' ? s.rows : undefined,
    columns: type === 'Matrix' ? s.columns : undefined,
    // Matrix defaults are true and false: send them so the stored config reads the same as the table looks.
    multiplePerRow: type === 'Matrix' ? s.multiplePerRow : undefined,
    requireEveryRow: s.requireEveryRow || undefined,
    lockedCells: s.lockedCells.length ? s.lockedCells : undefined,
    matchFact: s.matchFact || undefined,
    source: textOf(s.source),
    referenceKey: textOf(s.referenceKey),
    expression: textOf(s.expression),
    resultType: s.resultType || undefined,
    storeResult: s.storeResult || undefined,
    defaultValue: textOf(s.defaultValue),
    statement: type === 'Content' ? undefined : textOf(values.statement),
    markdown: type === 'Content' ? textOf(values.statement) : undefined,
  };
  return normalizeConfig(type, config);
}

/**
 * Puts the API's settings errors (`data.errors` keyed `config.<key>`) on the matching boxes, so a check the browser
 * could not run (another person changed the bank meanwhile) still shows beside its setting.
 */
export function showConfigErrors(form: UseFormReturn<QuestionForm>, error: unknown) {
  if (!isApiError(error)) return;
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const setting = /^config\.(\w+)$/.exec(key)?.[1];
    const message = messages[0];
    if (!setting || !message) continue;
    if (setting === 'statement' || setting === 'markdown') form.setError('statement', { message });
    else if (setting in form.getValues('settings')) {
      form.setError(`settings.${setting as keyof SettingsForm}`, { message });
    }
  }
}
