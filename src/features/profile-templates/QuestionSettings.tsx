import {
  calculationReferences,
  CheckboxField,
  CheckboxGroup,
  CONFIG_LIMITS,
  DateField,
  DEFAULT_UPLOAD_TYPES,
  KNOWN_FACTS,
  NO_ANSWER_TYPES,
  parseCalculation,
  type ProfileQuestionAdminDto,
  SelectField,
  TEXT_LIMITS,
  TextAreaField,
  TextField,
  US_STATES,
} from '@mmf/shared';
import { useId } from 'react';
import { Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useProfileQuestionsQuery } from '@/api/profileTemplatesApi';
import { toKey } from './labels';
import { factLabels } from './ruleFacts';
import type { QuestionForm } from './schemas';

type NumberKey =
  | 'minLength'
  | 'maxLength'
  | 'min'
  | 'max'
  | 'step'
  | 'decimals'
  | 'minSelections'
  | 'maxSelections'
  | 'maxItems'
  | 'maxSizeMb';

const CALC_FUNCTIONS =
  'if, sum, min, max, round, floor, ceil, abs, count, len, contains, coalesce, concat, upper, lower, today, year, age, years_between';

interface Props {
  form: UseFormReturn<QuestionForm>;
}

/** The rows or columns of a Matrix: a code and a label each, added and removed in place. */
function MatrixOptions({ form, name, noun, max }: Props & { name: 'rows' | 'columns'; noun: string; max: number }) {
  const id = useId();
  const { fields, append, remove } = useFieldArray({ control: form.control, name: `settings.${name}` });
  const error = form.formState.errors.settings?.[name];
  const message = error?.message ?? (Array.isArray(error) ? undefined : error?.root?.message);
  return (
    <fieldset className="mb-3" aria-describedby={message ? `${id}-error` : undefined}>
      <legend className="form-label fw-semibold fs-6 mb-1">{noun === 'row' ? 'Rows' : 'Columns'}</legend>
      {fields.map((field, index) => (
        <div key={field.id} className="row g-2 align-items-end mb-2">
          <div className="col-7">
            <label htmlFor={`${id}-label-${String(index)}`} className="form-label small mb-1">
              Label {index + 1}
            </label>
            <input
              id={`${id}-label-${String(index)}`}
              className="form-control"
              maxLength={CONFIG_LIMITS.matrixLabelMax}
              {...form.register(`settings.${name}.${index}.label`, {
                onChange: (event: { target: { value: string } }) => {
                  if (!form.getFieldState(`settings.${name}.${index}.code`).isDirty) {
                    form.setValue(`settings.${name}.${index}.code`, toKey(event.target.value).slice(0, 40));
                  }
                },
              })}
            />
          </div>
          <div className="col-3">
            <label htmlFor={`${id}-code-${String(index)}`} className="form-label small mb-1">
              Code
            </label>
            <input
              id={`${id}-code-${String(index)}`}
              className="form-control font-monospace"
              maxLength={40}
              {...form.register(`settings.${name}.${index}.code`)}
            />
          </div>
          <div className="col-2">
            <button
              type="button"
              className="btn btn-outline-danger w-100"
              aria-label={`Remove ${noun} ${String(index + 1)}`}
              onClick={() => remove(index)}
            >
              <i className="bi bi-trash" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
      {fields.length < max && (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() => append({ code: '', label: '' })}
        >
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add a {noun}
        </button>
      )}
      {message && (
        <div id={`${id}-error`} className="invalid-feedback d-block" aria-live="polite">
          {message}
        </div>
      )}
    </fieldset>
  );
}

/** Ticks the cells of the table that cannot be chosen. */
function LockedCells({ form }: Props) {
  const rows = form.watch('settings.rows').filter((row) => row.code);
  const columns = form.watch('settings.columns').filter((column) => column.code);
  if (!rows.length || !columns.length) return null;
  return (
    <Controller
      control={form.control}
      name="settings.lockedCells"
      render={({ field, fieldState }) => (
        <fieldset className="mb-3">
          <legend className="form-label fw-semibold fs-6 mb-1">Cells that cannot be chosen</legend>
          <table className="table table-sm align-middle mb-1">
            <thead>
              <tr>
                <td />
                {columns.map((column) => (
                  <th key={column.code} scope="col" className="text-center small">
                    {column.label || column.code}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code}>
                  <th scope="row" className="small">
                    {row.label || row.code}
                  </th>
                  {columns.map((column) => {
                    const cell = `${row.code}:${column.code}`;
                    return (
                      <td key={column.code} className="text-center">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          checked={field.value.includes(cell)}
                          aria-label={`Lock ${row.label || row.code}, ${column.label || column.code}`}
                          onChange={(event) =>
                            field.onChange(
                              event.target.checked
                                ? [...field.value, cell]
                                : field.value.filter((item) => item !== cell),
                            )
                          }
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {fieldState.error && (
            <div className="invalid-feedback d-block" aria-live="polite">
              {fieldState.error.message}
            </div>
          )}
        </fieldset>
      )}
    />
  );
}

/** What the expression reads, or why it does not parse: shown while it is typed. */
function ExpressionCheck({ expression, known }: { expression: string; known: ReadonlySet<string> }) {
  if (!expression.trim()) return null;
  const parsed = parseCalculation(expression);
  if (!parsed.ok) {
    return <div className="form-text text-danger">Does not work yet: {parsed.error}</div>;
  }
  const names = calculationReferences(expression);
  const unknown = names.filter((name) => !known.has(name));
  return (
    <div className="form-text">
      {names.length === 0 ? 'Reads no answers.' : `Reads: ${names.map((name) => `{${name}}`).join(', ')}.`}
      {unknown.length > 0 && (
        <span className="text-danger"> Unknown: {unknown.map((name) => `{${name}}`).join(', ')}.</span>
      )}
    </div>
  );
}

/** The settings of the chosen answer type (profile-question-types.md section 2), checked as the API checks them. */
export function QuestionSettings({ form }: Props) {
  const lookups = useLookupsQuery();
  const bank = useProfileQuestionsQuery();
  const ids = useId();
  const {
    register,
    watch,
    control,
    formState: { errors },
  } = form;
  const fieldType = watch('fieldType');
  const questionKey = watch('questionKey');
  const settings = watch('settings');
  const choiceCategory = watch('choiceCategory');
  const e = errors.settings;

  const numberField = (key: NumberKey, label: string, hint?: string) => (
    <div className="col-6">
      <TextField
        label={label}
        hint={hint}
        inputMode="decimal"
        error={e?.[key]?.message}
        {...register(`settings.${key}`)}
      />
    </div>
  );
  const others = (bank.data?.items ?? []).filter((item) => item.questionKey !== questionKey);
  const holdsAnswer = (item: ProfileQuestionAdminDto) => item.isActive && !NO_ANSWER_TYPES.has(item.fieldType);

  const choicePicker = () => {
    const choices = lookups.data?.choiceCategories.find((category) => category.code === choiceCategory)?.choices ?? [];
    if (!choices.length) return null;
    return (
      <>
        <CheckboxField
          label="Offer only some of the choices"
          hint="Off: every choice in the list is offered."
          {...register('settings.limitChoices')}
        />
        {settings.limitChoices && (
          <Controller
            control={control}
            name="settings.allowedChoices"
            render={({ field }) => (
              <CheckboxGroup
                compact
                legend="Choices to offer"
                options={choices.map((choice) => ({ value: choice.code, label: choice.label }))}
                value={field.value}
                onChange={field.onChange}
                error={e?.allowedChoices?.message}
              />
            )}
          />
        )}
      </>
    );
  };

  switch (fieldType) {
    case 'ShortText':
    case 'LongText': {
      const limit = fieldType === 'ShortText' ? CONFIG_LIMITS.shortTextLengthMax : TEXT_LIMITS.longTextMax;
      const fallback = fieldType === 'ShortText' ? TEXT_LIMITS.shortTextMax : TEXT_LIMITS.longTextMax;
      return (
        <>
          <div className="row">
            {numberField('minLength', 'Fewest characters', 'Optional.')}
            {numberField('maxLength', 'Most characters', `Up to ${String(limit)}. Empty means ${String(fallback)}.`)}
          </div>
          {fieldType === 'ShortText' && (
            <>
              <TextField
                label="Format pattern"
                hint="Optional. A regular expression the whole answer must match, such as ^\d{5}$."
                className="font-monospace"
                maxLength={CONFIG_LIMITS.patternMax}
                error={e?.pattern?.message}
                {...register('settings.pattern')}
              />
              {settings.pattern && (
                <TextField
                  label="Message when the format is wrong"
                  hint='Empty shows "Check the format."'
                  maxLength={CONFIG_LIMITS.patternMessageMax}
                  error={e?.patternMessage?.message}
                  {...register('settings.patternMessage')}
                />
              )}
            </>
          )}
        </>
      );
    }
    case 'Email':
      return (
        <CheckboxField
          label="No two people may give the same email"
          hint="Checked when answers are saved."
          {...register('settings.unique')}
        />
      );
    case 'Phone':
      return (
        <SelectField
          label="Phone numbers accepted"
          options={[
            { value: 'US', label: 'US numbers (10 digits)' },
            { value: 'any', label: 'Any country (with country code)' },
          ]}
          {...register('settings.phoneCountry')}
        />
      );
    case 'Number':
    case 'Decimal':
    case 'Currency':
    case 'Year':
      return (
        <>
          <div className="row">
            {numberField(
              'min',
              'Lowest',
              fieldType === 'Year'
                ? `Empty means ${String(TEXT_LIMITS.yearMin)}.`
                : fieldType === 'Currency'
                  ? 'Empty means $0.'
                  : 'Optional.',
            )}
            {numberField(
              'max',
              'Highest',
              fieldType === 'Year' ? `Empty means ${String(TEXT_LIMITS.yearMax)}.` : 'Optional.',
            )}
            {fieldType === 'Number' && numberField('step', 'Steps of', 'Optional. A whole number, such as 5.')}
            {fieldType === 'Decimal' &&
              numberField('decimals', 'Decimal places', `0 to ${String(CONFIG_LIMITS.decimalsMax)}. Empty means 2.`)}
          </div>
          {fieldType === 'Currency' && (
            <CheckboxField
              label="Allow cents"
              hint="Off keeps whole dollars, the program's money rule."
              {...register('settings.allowCents')}
            />
          )}
        </>
      );
    case 'Date':
      return (
        <>
          <div className="row">
            <div className="col-6">
              <Controller
                control={control}
                name="settings.minDate"
                render={({ field }) => (
                  <DateField
                    label="Earliest date"
                    error={e?.minDate?.message}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            </div>
            <div className="col-6">
              <Controller
                control={control}
                name="settings.maxDate"
                render={({ field }) => (
                  <DateField
                    label="Latest date"
                    error={e?.maxDate?.message}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            </div>
          </div>
          <SelectField
            label="Compared with today"
            hint="Today in Eastern Time."
            options={[
              { value: 'any', label: 'Any date' },
              { value: 'past', label: 'Before today' },
              { value: 'pastOrToday', label: 'Today or before' },
              { value: 'future', label: 'After today' },
              { value: 'todayOrFuture', label: 'Today or after' },
            ]}
            {...register('settings.dateRule')}
          />
        </>
      );
    case 'SingleChoice':
      return (
        <>
          <SelectField
            label="Show as"
            options={[
              { value: 'auto', label: 'Buttons for 6 or fewer choices, otherwise a dropdown' },
              { value: 'radio', label: 'Buttons' },
              { value: 'dropdown', label: 'Dropdown' },
            ]}
            {...register('settings.display')}
          />
          {choicePicker()}
        </>
      );
    case 'MultiChoice':
      return (
        <>
          {choicePicker()}
          <div className="row">
            {numberField('minSelections', 'Pick at least', 'Optional.')}
            {numberField('maxSelections', 'Pick at most', 'Optional.')}
          </div>
        </>
      );
    case 'Ranking':
      return (
        <>
          {choicePicker()}
          <div className="row">{numberField('maxItems', 'Rank at most', 'Optional, such as 3 for a top three.')}</div>
        </>
      );
    case 'Signature':
      return (
        <SelectField
          label="The typed name must match"
          options={[
            { value: '', label: "The form's person (student or guardian)" },
            { value: 'student.fullName', label: 'The student’s full name' },
            { value: 'guardian.fullName', label: 'The guardian’s full name' },
          ]}
          {...register('settings.matchFact')}
        />
      );
    case 'File':
      return (
        <>
          <Controller
            control={control}
            name="settings.acceptedFileTypes"
            render={({ field }) => (
              <CheckboxGroup
                compact
                legend="File types"
                hint="None ticked: every type the program allows."
                options={DEFAULT_UPLOAD_TYPES.map((type) => ({ value: type, label: type.toUpperCase() }))}
                value={field.value}
                onChange={field.onChange}
                error={e?.acceptedFileTypes?.message}
              />
            )}
          />
          <div className="row">
            {numberField(
              'maxSizeMb',
              'Largest file (MB)',
              `1 to ${String(CONFIG_LIMITS.maxSizeMbMax)}. Empty means ${String(CONFIG_LIMITS.defaultMaxSizeMb)}.`,
            )}
          </div>
        </>
      );
    case 'Address':
      return (
        <>
          <SelectField
            label="ZIP codes"
            options={[
              { value: 'zip5or9', label: '5 digits or ZIP+4 (01841 or 01841-1234)' },
              { value: 'zip5', label: '5 digits only (01841)' },
            ]}
            {...register('settings.zipFormat')}
          />
          <CheckboxField
            label="Accept only some states"
            hint="Off: every state and DC."
            {...register('settings.limitStates')}
          />
          {settings.limitStates && (
            <Controller
              control={control}
              name="settings.allowedStates"
              render={({ field }) => (
                <fieldset className="mb-3" aria-describedby={e?.allowedStates ? `${ids}-states-error` : undefined}>
                  <legend className="fs-6 fw-semibold mb-1">States accepted</legend>
                  <div className="row row-cols-4 row-cols-md-6 g-1">
                    {US_STATES.map((state) => (
                      <div key={state} className="col">
                        <div className="form-check">
                          <input
                            id={`${ids}-state-${state}`}
                            className="form-check-input"
                            type="checkbox"
                            checked={field.value.includes(state)}
                            onChange={(event) =>
                              field.onChange(
                                event.target.checked
                                  ? US_STATES.filter((item) => item === state || field.value.includes(item))
                                  : field.value.filter((item) => item !== state),
                              )
                            }
                          />
                          <label htmlFor={`${ids}-state-${state}`} className="form-check-label">
                            {state}
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  {e?.allowedStates && (
                    <div id={`${ids}-states-error`} className="invalid-feedback d-block" aria-live="polite">
                      {e.allowedStates.message}
                    </div>
                  )}
                </fieldset>
              )}
            />
          )}
        </>
      );
    case 'Matrix':
      return (
        <>
          <MatrixOptions form={form} name="rows" noun="row" max={CONFIG_LIMITS.matrixRowsMax} />
          <MatrixOptions form={form} name="columns" noun="column" max={CONFIG_LIMITS.matrixColumnsMax} />
          <CheckboxField
            label="Allow more than one choice in a row"
            hint="Off: one choice per row (buttons)."
            {...register('settings.multiplePerRow')}
          />
          <CheckboxField
            label="Every row needs a choice"
            hint="Applies once anything in the table is chosen."
            {...register('settings.requireEveryRow')}
          />
          <LockedCells form={form} />
        </>
      );
    case 'Display':
      return (
        <SelectField
          label="Value to show"
          placeholder="Choose a value"
          options={[
            ...KNOWN_FACTS.map((fact) => ({ value: fact, label: `Record: ${factLabels[fact]}` })),
            ...others.filter(holdsAnswer).map((item) => ({
              value: `answer:${item.questionKey}`,
              label: `Answer: ${item.label} (${item.questionKey})`,
            })),
          ]}
          error={e?.source?.message}
          {...register('settings.source')}
        />
      );
    case 'Reference':
      return (
        <SelectField
          label="Question to show again"
          placeholder="Choose a question"
          hint="Both places show and edit the same answer. Record fields cannot be repeated."
          options={others
            .filter((item) => holdsAnswer(item) && !item.boundField)
            .map((item) => ({ value: item.questionKey, label: `${item.label} (${item.questionKey})` }))}
          error={e?.referenceKey?.message}
          {...register('settings.referenceKey')}
        />
      );
    case 'Calculation': {
      const known = new Set<string>([...KNOWN_FACTS, ...others.map((item) => item.questionKey)]);
      return (
        <>
          <TextAreaField
            label="Calculation"
            rows={3}
            className="font-monospace"
            maxLength={CONFIG_LIMITS.expressionMax}
            hint={
              <>
                Use {'{question_key}'} for an answer and {'{student.graduationYear}'} for a record value. Functions:{' '}
                {CALC_FUNCTIONS}. Example: {'if({household_size} > 0, {household_income} / {household_size}, null)'}
              </>
            }
            error={e?.expression?.message}
            {...register('settings.expression')}
          />
          <ExpressionCheck expression={settings.expression} known={known} />
          <div className="row mt-2">
            <div className="col-6">
              <SelectField
                label="Result"
                placeholder="Choose"
                options={[
                  { value: 'number', label: 'Number' },
                  { value: 'currency', label: 'Dollar amount (whole dollars)' },
                  { value: 'text', label: 'Text' },
                  { value: 'boolean', label: 'Yes or no' },
                  { value: 'date', label: 'Date' },
                ]}
                error={e?.resultType?.message}
                {...register('settings.resultType')}
              />
            </div>
            {settings.resultType === 'number' &&
              numberField('decimals', 'Decimal places', `0 to ${String(CONFIG_LIMITS.decimalsMax)}. Empty means 2.`)}
          </div>
          <CheckboxField
            label="Save the result as an answer"
            hint="Saved, and audited, when the person saves the form. Off: worked out each time it is shown."
            {...register('settings.storeResult')}
          />
        </>
      );
    }
    case 'Hidden':
      return (
        <TextField
          label="Starting value"
          hint="Optional. Staff can change it; students never see it."
          maxLength={CONFIG_LIMITS.defaultValueMax}
          error={e?.defaultValue?.message}
          {...register('settings.defaultValue')}
        />
      );
    default:
      return null;
  }
}
