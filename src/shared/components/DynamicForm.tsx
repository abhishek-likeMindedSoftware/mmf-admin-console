import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import type {
  PreviewCheckDto,
  ProfileAnswerValue,
  ProfileFormDto,
  ProfileQuestionDto,
  ProfileSectionDto,
} from '../api/console-types';
import { easternToday, formatDate, formatDateTime } from '../format/dates';
import { formatNumber } from '../format/text';
import {
  type FormEntries,
  type FormValues,
  factsFor,
  factsWithCalculations,
  initialValues,
  isAnswerable,
  progressOf,
  validatedQuestion,
} from '../profile/form';
import { answerErrorMessage } from '../profile/messages';
import { answerFact, isRequiredNow, isShown } from '../profile/rules';
import { isIsoDate, TEXT_LIMITS, validateAnswer } from '../profile/validate';
import { AddressInput, type InputProps, MatrixInput, PhoneInput, RankingInput } from './profile/inputs';
import { DateInput } from './forms/DateInput';
import { SectionCard } from './SectionCard';

/** A single-choice question with more options than this shows a dropdown when its display is "auto". */
const RADIO_LIMIT = 6;

type Facts = Readonly<Record<string, ProfileAnswerValue | undefined>>;

/** How a fact or calculated value reads on screen. */
function readable(value: ProfileAnswerValue | undefined, resultType?: string): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return resultType === 'currency' ? `$${formatNumber(value)}` : formatNumber(value);
  if (typeof value === 'string') return isIsoDate(value) ? formatDate(value) : value;
  if (Array.isArray(value)) return value.join(', ');
  return null;
}

const numberOrNull = (raw: string): ProfileAnswerValue => {
  if (raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : raw;
};

const stepFor = (question: ProfileQuestionDto): string => {
  const { config, fieldType } = question;
  if (config.step) return String(config.step);
  if (fieldType === 'Decimal') return String(10 ** -(config.decimals ?? TEXT_LIMITS.defaultDecimals));
  if (fieldType === 'Currency') return config.allowCents ? '0.01' : '1';
  return '1';
};

/** The input for one question; group types render their own fieldset. */
function QuestionInput(props: InputProps & { facts: Facts }) {
  const { id, question, value, disabled, invalid, describedBy, onChange, facts } = props;
  const { config } = question;
  const control = `form-control ${invalid ? 'is-invalid' : ''}`;
  const common = { id, disabled, 'aria-invalid': invalid, 'aria-describedby': describedBy };
  const text = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const textChange = (raw: string) => onChange(raw === '' ? null : raw);

  switch (question.fieldType) {
    case 'LongText': {
      const max = config.maxLength ?? TEXT_LIMITS.longTextMax;
      return (
        <>
          <textarea
            {...common}
            className={control}
            rows={4}
            maxLength={max}
            value={text}
            placeholder={question.placeholder ?? undefined}
            onChange={(event) => textChange(event.target.value)}
          />
          <div className="form-text text-end mt-1">
            {formatNumber(text.length)} of {formatNumber(max)} characters
          </div>
        </>
      );
    }
    case 'Phone':
      return <PhoneInput {...props} />;
    case 'Number':
    case 'Decimal':
    case 'Year':
      return (
        <input
          {...common}
          className={control}
          type="number"
          inputMode={question.fieldType === 'Decimal' ? 'decimal' : 'numeric'}
          step={stepFor(question)}
          min={question.fieldType === 'Year' ? (config.min ?? TEXT_LIMITS.yearMin) : config.min}
          max={question.fieldType === 'Year' ? (config.max ?? TEXT_LIMITS.yearMax) : config.max}
          value={text}
          placeholder={question.placeholder ?? undefined}
          onChange={(event) => onChange(numberOrNull(event.target.value))}
        />
      );
    case 'Currency':
      return (
        <div className="input-group">
          <span className="input-group-text" aria-hidden="true">
            $
          </span>
          <input
            {...common}
            className={control}
            type="number"
            inputMode={config.allowCents ? 'decimal' : 'numeric'}
            step={stepFor(question)}
            min={config.min ?? 0}
            max={config.max}
            value={text}
            placeholder={question.placeholder ?? undefined}
            onChange={(event) => onChange(numberOrNull(event.target.value))}
          />
        </div>
      );
    case 'Date':
      return (
        <DateInput
          {...common}
          className={invalid ? 'is-invalid' : ''}
          min={config.minDate}
          max={config.maxDate}
          value={text}
          onChange={textChange}
        />
      );
    case 'Toggle':
      return (
        <div className="form-check form-switch">
          <input
            {...common}
            className={`form-check-input ${invalid ? 'is-invalid' : ''}`}
            type="checkbox"
            role="switch"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span className="form-check-label" aria-hidden="true">
            {value === true ? 'On' : 'Off'}
          </span>
        </div>
      );
    case 'SingleChoice':
      return (
        <select
          {...common}
          className={`form-select ${invalid ? 'is-invalid' : ''}`}
          value={text}
          onChange={(event) => textChange(event.target.value)}
        >
          <option value="">{question.placeholder ?? 'Pick one'}</option>
          {(question.choices ?? []).map((choice) => (
            <option key={choice.code} value={choice.code}>
              {choice.label}
            </option>
          ))}
        </select>
      );
    case 'Ranking':
      return <RankingInput {...props} />;
    case 'Address':
      return <AddressInput {...props} />;
    case 'Matrix':
      return <MatrixInput {...props} />;
    case 'File':
      return (
        <input
          {...common}
          className={control}
          type="file"
          disabled
          accept={config.acceptedFileTypes?.map((type) => `.${type}`).join(',')}
        />
      );
    case 'Display': {
      const shown = readable(config.source ? facts[config.source] : null) ?? question.displayValue;
      return (
        <p id={id} className="form-control-plaintext py-0 mb-0" aria-describedby={describedBy}>
          {shown ?? <span className="text-secondary">Not on the record</span>}
        </p>
      );
    }
    case 'Calculation': {
      const shown = readable(facts[answerFact(question.key)], config.resultType);
      return (
        <output id={id} className="d-block fw-semibold" aria-describedby={describedBy} aria-live="polite">
          {shown ?? <span className="text-secondary fw-normal">Not enough answers yet</span>}
        </output>
      );
    }
    default:
      // ShortText, Email, Signature, Hidden
      return (
        <input
          {...common}
          className={`${control} ${question.fieldType === 'Signature' ? 'fst-italic' : ''}`}
          type={question.fieldType === 'Email' ? 'email' : 'text'}
          autoComplete={
            question.fieldType === 'Email' ? 'email' : question.fieldType === 'Signature' ? 'name' : undefined
          }
          value={text}
          placeholder={question.placeholder ?? (question.fieldType === 'Signature' ? 'Type your full name' : undefined)}
          onChange={(event) => textChange(event.target.value)}
        />
      );
  }
}

/** Types that are a group of inputs: a fieldset and legend name them. */
const GROUPED = new Set<ProfileQuestionDto['fieldType']>(['YesNo', 'MultiChoice', 'Ranking', 'Address', 'Matrix']);

const usesRadios = (question: ProfileQuestionDto) =>
  question.fieldType === 'SingleChoice' &&
  question.config.display !== 'dropdown' &&
  (question.config.display === 'radio' || (question.choices?.length ?? 0) <= RADIO_LIMIT);

interface FieldProps {
  question: ProfileQuestionDto;
  value: ProfileAnswerValue;
  required: boolean;
  disabled: boolean;
  facts: Facts;
  errors: string[];
  onChange: (value: ProfileAnswerValue) => void;
  onLeave: () => void;
}

/**
 * A ref for a question's container that calls `onLeave` once focus moves outside it (not between the parts of an
 * address or a matrix), so errors wait until the person has finished with the question.
 */
function useFocusLeave(onLeave: () => void) {
  const latest = useRef(onLeave);
  latest.current = onLeave;
  const [node, setNode] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!node) return undefined;
    const handler = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node && node.contains(event.relatedTarget))) latest.current();
    };
    node.addEventListener('focusout', handler);
    return () => node.removeEventListener('focusout', handler);
  }, [node]);
  return setNode;
}

function RequiredMark({ required }: { required: boolean }) {
  return required ? <span className="text-danger"> (required)</span> : null;
}

/** One question: label or legend, help, the input, "Signed on", and its errors announced politely. */
function Field({ question, value, required, disabled, facts, errors, onChange, onLeave }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const box = useFocusLeave(onLeave);
  const invalid = errors.length > 0;
  const { config, fieldType } = question;

  if (fieldType === 'Content') {
    return <p className="mb-3">{config.markdown ?? question.label}</p>;
  }

  const helpParts: ReactNode[] = [];
  if (question.helpText) helpParts.push(question.helpText);
  if (fieldType === 'File') {
    const types = config.acceptedFileTypes?.length
      ? config.acceptedFileTypes.join(', ').toUpperCase()
      : 'PDF, JPG, PNG';
    helpParts.push(
      `Accepted: ${types}, up to ${String(config.maxSizeMb ?? 10)} MB. Files are uploaded in the student portal.`,
    );
  }
  if (question.sourceLabel) helpParts.push(<span className="fst-italic">{question.sourceLabel}</span>);
  const describedBy =
    [helpParts.length ? helpId : null, invalid ? errorId : null].filter(Boolean).join(' ') || undefined;

  const signedOn =
    (fieldType === 'Signature' || fieldType === 'Acknowledgement') && question.answeredAt && value ? (
      <div className="form-text">Signed on {formatDateTime(question.answeredAt)}</div>
    ) : null;
  const statement = fieldType === 'Signature' && config.statement ? <p className="mb-2">{config.statement}</p> : null;
  const help = helpParts.length > 0 && (
    <div id={helpId} className="form-text mt-0 mb-1">
      {helpParts.map((part, index) => (
        <span key={index}>
          {index > 0 && ' '}
          {part}
        </span>
      ))}
    </div>
  );
  const errorText = (
    <div id={errorId} aria-live="polite">
      {errors.map((code) => (
        <div key={code} className="invalid-feedback d-block">
          {answerErrorMessage(code, question)}
        </div>
      ))}
    </div>
  );
  const hiddenBadge =
    fieldType === 'Hidden' ? (
      <span className="badge text-bg-secondary ms-2 fw-normal">Hidden from students</span>
    ) : null;

  if (fieldType === 'Acknowledgement') {
    return (
      <div className="mb-3" ref={box}>
        <div className="form-check">
          <input
            id={id}
            className={`form-check-input ${invalid ? 'is-invalid' : ''}`}
            type="checkbox"
            disabled={disabled}
            checked={value === true}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(event) => onChange(event.target.checked)}
          />
          <label htmlFor={id} className="form-check-label">
            {config.statement ?? question.label}
            <RequiredMark required={required} />
          </label>
        </div>
        {help}
        {signedOn}
        {errorText}
      </div>
    );
  }

  const radios = fieldType === 'YesNo' || fieldType === 'MultiChoice' || usesRadios(question);
  if (radios || GROUPED.has(fieldType)) {
    const options =
      fieldType === 'YesNo'
        ? [
            { code: 'true', label: 'Yes' },
            { code: 'false', label: 'No' },
          ]
        : (question.choices ?? []);
    const multi = fieldType === 'MultiChoice';
    const picked = (code: string) =>
      multi
        ? Array.isArray(value) && value.includes(code)
        : fieldType === 'YesNo'
          ? (typeof value === 'boolean' ? String(value) : null) === code
          : value === code;
    const pick = (code: string, checked: boolean) => {
      if (multi) {
        const current = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
        const next = checked ? [...current, code] : current.filter((item) => item !== code);
        onChange(next.length ? next : null);
      } else onChange(fieldType === 'YesNo' ? code === 'true' : code);
    };
    return (
      <fieldset className="mb-3" disabled={disabled} aria-describedby={describedBy} ref={box}>
        <legend className="form-label fw-semibold fs-6 mb-1">
          {question.label}
          <RequiredMark required={required} />
        </legend>
        {help}
        {radios ? (
          options.map((option) => (
            <div key={option.code} className="form-check">
              <input
                id={`${id}-${option.code}`}
                className={`form-check-input ${invalid ? 'is-invalid' : ''}`}
                type={multi ? 'checkbox' : 'radio'}
                name={id}
                checked={picked(option.code)}
                onChange={(event) => pick(option.code, event.target.checked)}
              />
              <label htmlFor={`${id}-${option.code}`} className="form-check-label">
                {option.label}
              </label>
            </div>
          ))
        ) : (
          <QuestionInput
            id={id}
            question={question}
            value={value}
            disabled={disabled}
            invalid={invalid}
            describedBy={describedBy}
            onChange={onChange}
            facts={facts}
          />
        )}
        {errorText}
      </fieldset>
    );
  }

  const readOnlyType = fieldType === 'Display' || fieldType === 'Calculation';
  return (
    <div className="mb-3" ref={box}>
      {readOnlyType ? (
        <span id={`${id}-label`} className="form-label fw-semibold d-block">
          {question.label}
        </span>
      ) : (
        <label htmlFor={id} className="form-label fw-semibold">
          {question.label}
          <RequiredMark required={required} />
          {hiddenBadge}
        </label>
      )}
      {statement}
      {help}
      <QuestionInput
        id={id}
        question={question}
        value={value}
        disabled={disabled}
        invalid={invalid}
        describedBy={readOnlyType ? [`${id}-label`, describedBy].filter(Boolean).join(' ') : describedBy}
        onChange={onChange}
        facts={facts}
      />
      {signedOn}
      {errorText}
    </div>
  );
}

export interface DynamicFormState {
  values: FormValues;
  entries: FormEntries;
}

export interface DynamicFormProps {
  form: ProfileFormDto;
  /**
   * On: people can type and pick, so rules show and hide questions as they would in the portal. Nothing is saved
   * (the console preview). Off: every input is read only (Student 360).
   */
  sandbox?: boolean;
  /** Today in Eastern Time (yyyy-MM-dd) for date rules and calculations. Defaults to the clock. */
  today?: string;
  /** Called with the values and entries after every change (and once at the start). */
  onValuesChange?: (state: DynamicFormState) => void;
  /** Errors the API found (preview check): shown on their questions at once, without waiting for a blur. */
  serverErrors?: PreviewCheckDto['errors'];
}

const errorKey = (entryId: string | null, questionKey: string) => `${entryId ?? ''}|${questionKey}`;

/**
 * Renders a profile template (portal plan 5.3, profile-question-types.md): a card per section, nested cards for
 * sub-sections, repeatable entries, every question type, live show and require rules and calculations from the shared
 * evaluators, inline validation with the API's codes, and completion counted the same way as the API.
 */
export function DynamicForm({
  form,
  sandbox = false,
  today: todayProp,
  onValuesChange,
  serverErrors,
}: DynamicFormProps) {
  const today = todayProp ?? easternToday();
  const [state, setState] = useState<DynamicFormState>(() => initialValues(form));
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());
  const { values, entries } = state;
  const facts = factsFor(form, values, today);
  const progress = progressOf(form, values, entries, today);

  const notify = useRef(onValuesChange);
  notify.current = onValuesChange;
  // A block body: the effect must return nothing (a callback's result would be taken as a clean-up function).
  useEffect(() => {
    notify.current?.(state);
  }, [state]);

  const serverByKey = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const error of serverErrors ?? []) map.set(errorKey(error.entryId, error.questionKey), error.codes);
    return map;
  }, [serverErrors]);

  const setValue = (key: string, value: ProfileAnswerValue) =>
    setState((current) => ({ ...current, values: { ...current.values, [key]: value } }));
  const setEntries = (key: string, next: FormEntries[string]) =>
    setState((current) => ({ ...current, entries: { ...current.entries, [key]: next } }));
  const touch = (key: string) => setTouched((current) => (current.has(key) ? current : new Set(current).add(key)));

  const questionList = (
    questions: ProfileQuestionDto[],
    current: FormValues,
    ruleFacts: Facts,
    entryId: string | null,
    update: (key: string, value: ProfileAnswerValue) => void,
  ) =>
    questions
      .filter((question) => isShown(question.rules, ruleFacts))
      .map((question) => {
        const value = current[question.valueKey] ?? null;
        const required = isAnswerable(question) && isRequiredNow(question.rules, question.isRequired, ruleFacts);
        const key = errorKey(entryId, question.key);
        const errors =
          serverByKey.get(key) ??
          (touched.has(key) && isAnswerable(question)
            ? validateAnswer(validatedQuestion(question), value, { required, facts: ruleFacts, today })
            : []);
        return (
          <Field
            key={question.key}
            question={question}
            value={value}
            required={required}
            disabled={!sandbox || (!!question.boundField && !question.editable)}
            facts={ruleFacts}
            errors={errors}
            onChange={(next) => update(question.valueKey, next)}
            onLeave={() => touch(key)}
          />
        );
      });

  const sectionBody = (section: ProfileSectionDto) => {
    if (!section.isRepeatable) return questionList(section.questions, values, facts, null, setValue);
    const list = entries[section.key] ?? [];
    const max = section.maxEntries ?? 20;
    return (
      <>
        {list.length === 0 && <p className="text-secondary">No entries yet.</p>}
        {list.map((entry, index) => {
          // Inside an entry, rules and calculations look at the same entry first.
          const entryFacts = factsWithCalculations(section.questions, entry.values, facts, today) as Facts;
          const update = (key: string, value: ProfileAnswerValue) =>
            setEntries(
              section.key,
              list.map((other) =>
                other.id === entry.id ? { ...other, values: { ...other.values, [key]: value } } : other,
              ),
            );
          return (
            <fieldset key={entry.id} className="border rounded p-3 mb-3">
              <legend className="float-none w-auto px-2 fs-6 fw-semibold mb-0">
                {section.title} {index + 1}
              </legend>
              {questionList(section.questions, entry.values, entryFacts, entry.id, update)}
              {sandbox && (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() =>
                    setEntries(
                      section.key,
                      list.filter((other) => other.id !== entry.id),
                    )
                  }
                >
                  Remove {section.title.toLowerCase()} {index + 1}
                </button>
              )}
            </fieldset>
          );
        })}
        {sandbox && list.length < max && (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() => setEntries(section.key, [...list, { id: `entry-${String(Date.now())}`, values: {} }])}
          >
            Add an entry
          </button>
        )}
      </>
    );
  };

  const visibleSections = form.sections.filter((section) => isShown(section.rules, facts));

  return (
    <div className="row g-4">
      <div className="col-12">
        <div className="d-flex align-items-center gap-3" aria-live="polite">
          <div
            className="progress flex-grow-1"
            role="progressbar"
            aria-label="Profile complete"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-bar" style={{ width: `${String(progress.percent)}%` }} />
          </div>
          <span className="small text-nowrap">{progress.percent}% complete</span>
        </div>
        {progress.missing.length > 0 && (
          <p className="small text-secondary mt-2 mb-0">
            Still needed: {progress.missing.map((item) => item.label).join(', ')}
          </p>
        )}
      </div>
      {visibleSections.map((section) => (
        <div key={section.key} className="col-12">
          <SectionCard title={section.title} description={section.description ?? undefined}>
            {sectionBody(section)}
            {section.subSections
              .filter((sub) => isShown(sub.rules, facts))
              .map((sub) => (
                <SectionCard key={sub.key} nested title={sub.title} description={sub.description ?? undefined}>
                  {sectionBody(sub)}
                </SectionCard>
              ))}
          </SectionCard>
        </div>
      ))}
    </div>
  );
}
