import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { useFieldIds } from './fieldIds';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  options: readonly SelectOption[];
  /** The first, empty choice, such as "Choose a college". */
  placeholder?: string;
  error?: string;
  hint?: ReactNode;
}

/** A labelled select for react-hook-form, with the hint and error linked through `aria-describedby`. */
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, options, placeholder, error, hint, className = '', ...selectProps },
  ref,
) {
  const { id, hintId, errorId, describedBy } = useFieldIds(!!hint, !!error);
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        {label}
      </label>
      {hint && (
        <div id={hintId} className="form-text mt-0 mb-1">
          {hint}
        </div>
      )}
      <select
        ref={ref}
        id={id}
        className={`form-select ${error ? 'is-invalid' : ''} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...selectProps}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
});
