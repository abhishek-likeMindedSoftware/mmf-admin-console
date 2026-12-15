import { type ReactNode } from 'react';
import { DateInput, type DateInputProps } from './DateInput';
import { useFieldIds } from './fieldIds';

export interface DateFieldProps extends Omit<DateInputProps, 'id'> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

/** A labelled DateInput (mm/dd/yyyy) with its hint and error, laid out like TextField. Use through `Controller`. */
export function DateField({ label, error, hint, ...inputProps }: DateFieldProps) {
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
      <DateInput
        id={id}
        className={error ? 'is-invalid' : ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
}
