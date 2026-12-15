import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react';
import { formatTypedUsDate, isoToUsDate, US_DATE_PLACEHOLDER, usDateToIso } from '../../format/dates';
import { isIsoDate } from '../../profile/validate';

export interface DateInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'size'> {
  /** The date as yyyy-mm-dd, or '' for none. Text that is not a date yet is shown as typed. */
  value: string;
  /**
   * Called on every edit: yyyy-mm-dd once the text is a complete, real date, '' when it is cleared, otherwise the text as
   * typed (so validation reports it as not a date rather than as missing).
   */
  onChange: (value: string) => void;
  /** Earliest and latest dates the calendar offers, yyyy-mm-dd. Validation still checks them. */
  min?: string;
  max?: string;
  /** The small size, for grid filter rows. */
  compact?: boolean;
  /** The calendar button's accessible name. */
  pickerLabel?: string;
}

type PickerInput = HTMLInputElement & { showPicker?: () => void };

const display = (value: string) => (isIsoDate(value) ? isoToUsDate(value) : value);

/**
 * The one date input of the console and the portal. It always shows and accepts mm/dd/yyyy, whatever the browser's
 * language (a native date input follows the computer's settings, such as dd-mm-yyyy), adds the slashes while typing, and
 * has a calendar button. The value stays yyyy-mm-dd, the format the API takes. Use it with react-hook-form through
 * `Controller`; `id` and the `aria-*` attributes go on the text box, so labels and errors work as for any input.
 */
export function DateInput({
  value,
  onChange,
  min,
  max,
  compact = false,
  pickerLabel = 'Choose a date',
  className = '',
  disabled,
  readOnly,
  ...inputProps
}: DateInputProps) {
  const [text, setText] = useState(() => display(value));
  const emitted = useRef(value);
  const picker = useRef<PickerInput>(null);

  // A new value from outside (a reset, a filter cleared) replaces the text; the echo of our own edit does not.
  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setText(display(value));
    }
  }, [value]);

  const emit = (next: string) => {
    emitted.current = next;
    onChange(next);
  };

  const onType = (raw: string) => {
    const formatted = formatTypedUsDate(raw);
    setText(formatted);
    emit(formatted === '' ? '' : (usDateToIso(formatted) ?? formatted));
  };

  const onPicked = (iso: string) => {
    setText(display(iso));
    emit(iso);
  };

  const openPicker = () => {
    const input = picker.current;
    if (!input) return;
    try {
      if (typeof input.showPicker === 'function') input.showPicker();
      else input.focus();
    } catch {
      // Some browsers refuse showPicker outside a direct click; typing the date still works.
    }
  };

  const locked = disabled === true || readOnly === true;

  return (
    <div className={`input-group position-relative ${compact ? 'input-group-sm' : ''}`}>
      <input
        type="text"
        inputMode="numeric"
        placeholder={US_DATE_PLACEHOLDER}
        maxLength={US_DATE_PLACEHOLDER.length}
        className={`form-control ${className}`}
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => onType(event.target.value)}
        {...inputProps}
      />
      <button
        type="button"
        className="btn btn-outline-secondary"
        aria-label={pickerLabel}
        disabled={locked}
        onClick={openPicker}
      >
        <i className="bi bi-calendar3" aria-hidden="true" />
      </button>
      <input
        ref={picker}
        type="date"
        className="mmf-date-picker"
        tabIndex={-1}
        aria-hidden="true"
        min={min}
        max={max}
        value={isIsoDate(value) ? value : ''}
        disabled={locked}
        onChange={(event) => onPicked(event.target.value)}
      />
    </div>
  );
}
