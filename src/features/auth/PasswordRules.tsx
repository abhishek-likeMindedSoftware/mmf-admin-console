import { HAS_DIGIT, HAS_LETTER, PASSWORD_MIN } from './schemas';

const rules = [
  { label: `At least ${PASSWORD_MIN} characters`, met: (value: string) => value.length >= PASSWORD_MIN },
  { label: 'A letter', met: (value: string) => HAS_LETTER.test(value) },
  { label: 'A number', met: (value: string) => HAS_DIGIT.test(value) },
];

/**
 * A visual checklist of the password rule that ticks as the user types. The field's hint already gives the rule to
 * screen readers, so this list is hidden from them rather than announced on every key press.
 */
export function PasswordRules({ value }: { value: string }) {
  return (
    <ul className="mmf-password-rules" aria-hidden="true">
      {rules.map((rule) => {
        const met = rule.met(value);
        return (
          <li key={rule.label} className={met ? 'is-met' : undefined}>
            <i className={`bi ${met ? 'bi-check-circle-fill' : 'bi-circle'}`} />
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}
