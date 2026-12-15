import { type ReactNode, useId } from 'react';

export interface CheckboxOption {
  value: string;
  label: string;
  hint?: ReactNode;
  disabled?: boolean;
}

export interface CheckboxGroupProps {
  legend: string;
  options: readonly CheckboxOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  error?: string;
  hint?: ReactNode;
  disabled?: boolean;
  /** Visually smaller legend, for a group inside a larger form section. */
  compact?: boolean;
}

/**
 * A set of checkboxes in a fieldset with a legend (use with react-hook-form's Controller). The hint and error are
 * linked to the group; the order of `value` follows the options.
 */
export function CheckboxGroup({
  legend,
  options,
  value,
  onChange,
  error,
  hint,
  disabled = false,
  compact = false,
}: CheckboxGroupProps) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;

  const toggle = (option: string, checked: boolean) => {
    const next = new Set(value);
    if (checked) next.add(option);
    else next.delete(option);
    onChange(options.map((item) => item.value).filter((item) => next.has(item)));
  };

  return (
    <fieldset className="mb-3" aria-describedby={describedBy} disabled={disabled}>
      <legend className={compact ? 'fs-6 fw-semibold mb-1' : 'form-label fw-semibold fs-6 mb-1'}>{legend}</legend>
      {hint && (
        <div id={`${id}-hint`} className="form-text mt-0 mb-2">
          {hint}
        </div>
      )}
      {options.map((option, index) => {
        const optionId = `${id}-${index}`;
        return (
          <div key={option.value} className="form-check mb-1">
            <input
              id={optionId}
              type="checkbox"
              className={`form-check-input ${error ? 'is-invalid' : ''}`}
              checked={value.includes(option.value)}
              disabled={option.disabled}
              onChange={(event) => toggle(option.value, event.target.checked)}
            />
            <label htmlFor={optionId} className="form-check-label">
              {option.label}
              {option.hint && <span className="d-block small text-secondary">{option.hint}</span>}
            </label>
          </div>
        );
      })}
      {error && (
        <div id={`${id}-error`} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </fieldset>
  );
}
