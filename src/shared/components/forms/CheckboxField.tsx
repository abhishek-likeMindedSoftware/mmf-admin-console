import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { useFieldIds } from './fieldIds';

export interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: ReactNode;
  hint?: ReactNode;
  /** Shows a switch, for on and off settings. */
  asSwitch?: boolean;
}

/** One labelled checkbox or switch for react-hook-form (`{...register('isActive')}`), with its hint linked. */
export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(function CheckboxField(
  { label, hint, asSwitch = false, className = '', ...inputProps },
  ref,
) {
  const { id, hintId, describedBy } = useFieldIds(!!hint, false);
  return (
    <div className={`form-check ${asSwitch ? 'form-switch' : ''} mb-3 ${className}`}>
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="form-check-input"
        role={asSwitch ? 'switch' : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      <label htmlFor={id} className="form-check-label">
        {label}
      </label>
      {hint && (
        <div id={hintId} className="form-text mt-0">
          {hint}
        </div>
      )}
    </div>
  );
});
