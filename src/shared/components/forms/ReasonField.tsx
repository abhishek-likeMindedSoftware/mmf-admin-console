import { forwardRef, type ReactNode } from 'react';
import { REASON_MAX } from '../../validation/reason';
import { TextAreaField, type TextAreaFieldProps } from './TextAreaField';

export type ReasonFieldProps = Omit<TextAreaFieldProps, 'label' | 'hint' | 'maxLength'> & {
  /** Overrides "Reason for the change", for example "Resolution note". */
  label?: string;
  hint?: ReactNode;
};

/** "Reason for the change": the reason every audited staff change carries (pair with `reasonSchema`). */
export const ReasonField = forwardRef<HTMLTextAreaElement, ReasonFieldProps>(function ReasonField(props, ref) {
  return (
    <TextAreaField
      ref={ref}
      label="Reason for the change"
      hint="Kept in the audit log. 10 to 500 characters."
      maxLength={REASON_MAX}
      {...props}
    />
  );
});
