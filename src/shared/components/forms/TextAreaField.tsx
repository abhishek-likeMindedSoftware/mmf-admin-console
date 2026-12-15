import { forwardRef, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { useFieldIds } from './fieldIds';

export interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

/** A labelled multi-line input for react-hook-form, with the hint and error linked through `aria-describedby`. */
export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, error, hint, className = '', rows = 3, ...areaProps },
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
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        className={`form-control ${error ? 'is-invalid' : ''} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...areaProps}
      />
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
});
