import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { useFieldIds } from './fieldIds';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  /** The validation message; marks the input invalid and links the message to it. */
  error?: string;
  hint?: ReactNode;
  /** Content inside an input group after the input, such as the Show password button. */
  append?: ReactNode;
}

/**
 * A labelled input for react-hook-form (`{...register('email')}`): a visible label, the hint and the error linked
 * through `aria-describedby`, and `aria-invalid` when there is an error.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, append, className = '', ...inputProps },
  ref,
) {
  const { id, hintId, errorId, describedBy } = useFieldIds(!!hint, !!error);

  const input = (
    <input
      ref={ref}
      id={id}
      className={`form-control ${error ? 'is-invalid' : ''} ${className}`}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      {...inputProps}
    />
  );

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
      {append ? (
        <div className={`input-group ${error ? 'has-validation' : ''}`}>
          {input}
          {append}
        </div>
      ) : (
        input
      )}
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
});
