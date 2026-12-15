import { useEffect, useId, useState } from 'react';
import type { AddressValue, MatrixValue, ProfileAnswerValue, ProfileQuestionDto } from '../../api/console-types';
import { US_STATES } from '../../profile/validate';

export interface InputProps {
  id: string;
  question: ProfileQuestionDto;
  value: ProfileAnswerValue;
  disabled: boolean;
  invalid: boolean;
  describedBy: string | undefined;
  onChange: (value: ProfileAnswerValue) => void;
}

// ---------- phone ----------
const digitsOf = (text: string) => text.replace(/\D/g, '');

/** A US number as "(617) 555-0142"; anything else as typed. */
function formatPhone(value: string, country: 'US' | 'any'): string {
  const digits = digitsOf(value);
  if (country === 'US' && value.startsWith('+1') && digits.length === 11) {
    return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return value;
}

/** The E.164 value for what was typed: US numbers gain +1; other countries keep their + and digits only. */
function toE164(text: string, country: 'US' | 'any'): string | null {
  const digits = digitsOf(text);
  if (!digits) return null;
  if (country === 'US') {
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
    return text.trim();
  }
  return text.trim().startsWith('+') ? `+${digits}` : text.trim();
}

export function PhoneInput({ id, question, value, disabled, invalid, describedBy, onChange }: InputProps) {
  const country = question.config.phoneCountry ?? 'US';
  const stored = typeof value === 'string' ? value : '';
  const [text, setText] = useState(() => formatPhone(stored, country));
  // A value set from outside (another place showing the same answer) replaces what is typed.
  useEffect(() => {
    if (toE164(text, country) !== (stored || null)) setText(formatPhone(stored, country));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only an outside change of the stored value resets the text
  }, [stored, country]);
  return (
    <input
      id={id}
      className={`form-control ${invalid ? 'is-invalid' : ''}`}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      disabled={disabled}
      value={text}
      placeholder={question.placeholder ?? (country === 'US' ? '(617) 555-0142' : '+44 20 7123 4567')}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      onChange={(event) => {
        setText(event.target.value);
        onChange(toE164(event.target.value, country));
      }}
      onBlur={() => setText(formatPhone(stored, country))}
    />
  );
}

// ---------- ranking ----------
export function RankingInput({ id, question, value, disabled, invalid, describedBy, onChange }: InputProps) {
  const choices = question.choices ?? [];
  const ranked = Array.isArray(value) ? value.filter((code): code is string => typeof code === 'string') : [];
  const labelOf = (code: string) => choices.find((choice) => choice.code === code)?.label ?? code;
  const max = question.config.maxItems ?? choices.length;
  const [status, setStatus] = useState('');
  const set = (next: string[], message: string) => {
    onChange(next.length ? next : null);
    setStatus(message);
  };
  const move = (index: number, by: number) => {
    const next = [...ranked];
    const [item] = next.splice(index, 1);
    if (item === undefined) return;
    next.splice(index + by, 0, item);
    set(next, `${labelOf(item)} moved to number ${String(index + by + 1)}.`);
  };
  const unranked = choices.filter((choice) => !ranked.includes(choice.code));

  return (
    <div id={id} aria-describedby={describedBy} className={invalid ? 'is-invalid' : undefined}>
      <ol className="list-group list-group-numbered mb-2" aria-label="Your ranking">
        {ranked.length === 0 && <li className="list-group-item text-secondary">Nothing ranked yet.</li>}
        {ranked.map((code, index) => (
          <li key={code} className="list-group-item d-flex align-items-center gap-2">
            <span className="flex-grow-1">{labelOf(code)}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={disabled || index === 0}
              aria-label={`Move ${labelOf(code)} up`}
              onClick={() => move(index, -1)}
            >
              <i className="bi bi-arrow-up" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={disabled || index === ranked.length - 1}
              aria-label={`Move ${labelOf(code)} down`}
              onClick={() => move(index, 1)}
            >
              <i className="bi bi-arrow-down" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              disabled={disabled}
              aria-label={`Remove ${labelOf(code)} from the ranking`}
              onClick={() =>
                set(
                  ranked.filter((item) => item !== code),
                  `${labelOf(code)} removed.`,
                )
              }
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      {unranked.length > 0 && (
        <div className="d-flex flex-wrap gap-2">
          {unranked.map((choice) => (
            <button
              key={choice.code}
              type="button"
              className="btn btn-sm btn-outline-primary"
              disabled={disabled || ranked.length >= max}
              onClick={() =>
                set([...ranked, choice.code], `${choice.label} added as number ${String(ranked.length + 1)}.`)
              }
            >
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              {choice.label}
            </button>
          ))}
        </div>
      )}
      <span className="visually-hidden" aria-live="polite">
        {status}
      </span>
    </div>
  );
}

// ---------- address ----------
const EMPTY_ADDRESS: AddressValue = { line1: null, line2: null, city: null, state: null, postalCode: null };

const asAddress = (value: ProfileAnswerValue): AddressValue =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? { ...EMPTY_ADDRESS, ...(value as Partial<AddressValue>) }
    : EMPTY_ADDRESS;

export function AddressInput({ question, value, disabled, invalid, describedBy, onChange }: InputProps) {
  const id = useId();
  const address = asAddress(value);
  const states: readonly string[] = question.config.allowedStates?.length ? question.config.allowedStates : US_STATES;
  const set = (part: keyof AddressValue, text: string) => {
    const next = { ...address, [part]: text === '' ? null : text };
    onChange(Object.values(next).every((item) => !item) ? null : next);
  };
  const input = (part: keyof AddressValue, label: string, autoComplete: string, className = 'col-12') => (
    <div className={className}>
      <label htmlFor={`${id}-${part}`} className="form-label small mb-1">
        {label}
      </label>
      <input
        id={`${id}-${part}`}
        className={`form-control ${invalid ? 'is-invalid' : ''}`}
        disabled={disabled}
        autoComplete={autoComplete}
        value={address[part] ?? ''}
        aria-describedby={describedBy}
        onChange={(event) => set(part, event.target.value)}
      />
    </div>
  );
  return (
    <div className="row g-2">
      {input('line1', 'Street address', 'address-line1')}
      {input('line2', 'Apartment, suite or unit (optional)', 'address-line2')}
      {input('city', 'City or town', 'address-level2', 'col-md-6')}
      <div className="col-6 col-md-3">
        <label htmlFor={`${id}-state`} className="form-label small mb-1">
          State
        </label>
        <select
          id={`${id}-state`}
          className={`form-select ${invalid ? 'is-invalid' : ''}`}
          disabled={disabled}
          autoComplete="address-level1"
          value={address.state ?? ''}
          aria-describedby={describedBy}
          onChange={(event) => set('state', event.target.value)}
        >
          <option value="">Pick</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>
      {input('postalCode', 'ZIP code', 'postal-code', 'col-6 col-md-3')}
    </div>
  );
}

// ---------- matrix ----------
const asMatrix = (value: ProfileAnswerValue): MatrixValue =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as MatrixValue) : {};

export function MatrixInput({ question, value, disabled, invalid, describedBy, onChange }: InputProps) {
  const id = useId();
  const { rows = [], columns = [], lockedCells = [] } = question.config;
  const multiple = question.config.multiplePerRow !== false;
  const matrix = asMatrix(value);
  const toggle = (row: string, column: string, checked: boolean) => {
    const current = matrix[row] ?? [];
    const cells = multiple
      ? checked
        ? [...current, column]
        : current.filter((item) => item !== column)
      : checked
        ? [column]
        : [];
    const next = { ...matrix, [row]: cells };
    onChange(Object.values(next).some((items) => items.length > 0) ? next : null);
  };
  return (
    <div className="table-responsive">
      <table
        className={`table table-sm align-middle mb-0 ${invalid ? 'border border-danger' : ''}`}
        aria-describedby={describedBy}
      >
        <caption className="visually-hidden">{question.label}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((column) => (
              <th key={column.code} scope="col" className="text-center">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.code}>
              <th scope="row">{row.label}</th>
              {columns.map((column) => {
                const locked = lockedCells.includes(`${row.code}:${column.code}`);
                return (
                  <td key={column.code} className="text-center">
                    <input
                      className="form-check-input"
                      type={multiple ? 'checkbox' : 'radio'}
                      name={multiple ? undefined : `${id}-${row.code}`}
                      disabled={disabled || locked}
                      checked={(matrix[row.code] ?? []).includes(column.code)}
                      aria-label={`${row.label}, ${column.label}${locked ? ' (not available)' : ''}`}
                      onChange={(event) => toggle(row.code, column.code, event.target.checked)}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
