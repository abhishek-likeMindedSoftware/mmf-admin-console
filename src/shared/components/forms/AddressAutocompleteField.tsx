import { forwardRef, type KeyboardEvent, type ReactNode, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import {
  type AutocompleteSessionToken,
  type LatLngBounds,
  type LookedUpAddress,
  type PlacePrediction,
  fetchAddress,
  fetchAddressSuggestions,
  loadPlacesLibrary,
} from '../../maps/googlePlaces';
import { useFieldIds } from './fieldIds';

/** Google is asked once typing pauses this long, and only from this many characters. */
const SEARCH_DELAY_MS = 250;
const MIN_SEARCH_LENGTH = 3;

export interface AddressAutocompleteFieldProps {
  label: string;
  value: string;
  /** Called as the user types, and with the street address of a chosen suggestion. */
  onChange: (value: string) => void;
  /** Called with the chosen suggestion's address, so the form can fill line 2, city, state and ZIP. */
  onAddressSelected: (address: LookedUpAddress) => void;
  onBlur?: () => void;
  name?: string;
  /** The Google Maps browser key. Without it the field is a plain text input. */
  apiKey?: string;
  /** ISO 3166 region codes the suggestions come from. */
  regionCodes?: string[];
  /** Suggestions in this area come first. */
  bounds?: LatLngBounds;
  maxLength?: number;
  error?: string;
  hint?: ReactNode;
  readOnly?: boolean;
}

type LookupState = 'idle' | 'unavailable';

/**
 * A street address input that suggests addresses from Google Places as the user types (the ARIA 1.2 combobox pattern:
 * arrow keys move through the list, Enter chooses, Escape closes the list without closing the panel around it).
 * Choosing a suggestion fills this field with the street address and hands the rest of the address to the form.
 */
export const AddressAutocompleteField = forwardRef<HTMLInputElement, AddressAutocompleteFieldProps>(function AddressAutocompleteField(
  { label, value, onChange, onAddressSelected, onBlur, name, apiKey, regionCodes = ['us'], bounds, maxLength, error, hint, readOnly },
  ref,
) {
  const lookup = Boolean(apiKey) && !readOnly;
  const [lookupState, setLookupState] = useState<LookupState>('idle');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlacePrediction[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState('');
  const debouncedQuery = useDebouncedValue(query, SEARCH_DELAY_MS);
  const places = useRef<Awaited<ReturnType<typeof loadPlacesLibrary>> | null>(null);
  const sessionToken = useRef<AutocompleteSessionToken | null>(null);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

  const unavailableHint = lookupState === 'unavailable' ? 'Address lookup is not available right now. Type the address.' : undefined;
  const { id, hintId, errorId, describedBy } = useFieldIds(!!(unavailableHint ?? hint), !!error);
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${String(index)}`;
  const expanded = lookup && open && suggestions.length > 0;

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const ensureLibrary = async () => {
    if (!apiKey || places.current) return places.current;
    try {
      places.current = await loadPlacesLibrary(apiKey);
      return places.current;
    } catch {
      setLookupState('unavailable');
      return null;
    }
  };

  // Ask Google once typing pauses; a slower answer to an earlier query is dropped.
  useEffect(() => {
    if (!lookup) return;
    const input = debouncedQuery.trim();
    if (input.length < MIN_SEARCH_LENGTH) {
      setSuggestions([]);
      return;
    }
    const current = ++requestId.current;
    void (async () => {
      const library = await ensureLibrary();
      if (!library) return;
      sessionToken.current ??= new library.AutocompleteSessionToken();
      try {
        const found = await fetchAddressSuggestions(library, { input, sessionToken: sessionToken.current, regionCodes, bounds });
        if (current !== requestId.current) return;
        setSuggestions(found);
        setActive(-1);
        // The list opens only while the user is still in the field.
        setOpen(document.activeElement === inputRef.current);
        setStatus(
          found.length === 0
            ? 'No addresses found. Keep typing or enter the address yourself.'
            : `${String(found.length)} ${found.length === 1 ? 'address' : 'addresses'} found. Use the up and down arrows to choose one.`,
        );
      } catch {
        if (current === requestId.current) {
          setSuggestions([]);
          setStatus('Address suggestions are not available right now. Type the address.');
        }
      }
    })();
    // ensureLibrary, regionCodes and bounds are fixed for the life of the field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, lookup]);

  // Escape closes the list only. It is handled on the input itself, before the panel's own Escape handler closes the panel.
  useEffect(() => {
    const input = inputRef.current;
    if (!input || !expanded) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close();
    };
    input.addEventListener('keydown', onEscape);
    return () => input.removeEventListener('keydown', onEscape);
  }, [expanded]);

  const choose = async (prediction: PlacePrediction) => {
    requestId.current++;
    close();
    setSuggestions([]);
    setQuery('');
    try {
      const address = await fetchAddress(prediction);
      onChange(address.line1 || value);
      onAddressSelected(address);
      setStatus('Address filled in. Check the city, state and ZIP code.');
    } catch {
      setStatus('That address could not be loaded. Type it in instead.');
    } finally {
      // Choosing a place ends Google's billing session; the next search starts a new one.
      sessionToken.current = null;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!lookup) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!expanded) {
          setOpen(suggestions.length > 0);
          return;
        }
        setActive((index) => (index + 1) % suggestions.length);
        return;
      case 'ArrowUp':
        if (!expanded) return;
        event.preventDefault();
        setActive((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
        return;
      case 'Enter': {
        const chosen = expanded ? suggestions[active] : undefined;
        if (!chosen) return;
        event.preventDefault();
        void choose(chosen);
        return;
      }
      case 'Tab':
        close();
        return;
    }
  };

  const shownHint = unavailableHint ?? hint;

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        {label}
      </label>
      {shownHint && (
        <div id={hintId} className="form-text mt-0 mb-1">
          {shownHint}
        </div>
      )}
      <div className="position-relative">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          className={`form-control ${error ? 'is-invalid' : ''}`}
          value={value}
          maxLength={maxLength}
          readOnly={readOnly}
          autoComplete={lookup ? 'off' : 'address-line1'}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...(lookup
            ? {
                role: 'combobox',
                'aria-autocomplete': 'list' as const,
                'aria-expanded': expanded,
                'aria-controls': listId,
                'aria-activedescendant': expanded && active >= 0 ? optionId(active) : undefined,
              }
            : {})}
          onChange={(event) => {
            onChange(event.target.value);
            if (lookup) setQuery(event.target.value);
          }}
          onFocus={() => {
            if (lookup) void ensureLibrary();
          }}
          onBlur={() => {
            close();
            onBlur?.();
          }}
          onKeyDown={onKeyDown}
        />
        {lookup && (
          <div className={`mmf-address-suggestions card shadow-sm ${expanded ? '' : 'd-none'}`}>
            {/* The combobox pattern: the input owns the keyboard, the list is its popup. */}
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role */}
            <ul id={listId} role="listbox" aria-label={`${label} suggestions`} className="list-group list-group-flush mb-0">
              {suggestions.map((prediction, index) => (
                // The keyboard works on the input (aria-activedescendant), so an option takes clicks only.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={prediction.placeId}
                  id={optionId(index)}
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === active}
                  className={`list-group-item list-group-item-action mmf-address-option ${index === active ? 'active' : ''}`}
                  // Keep focus in the input so blur does not close the list before the click lands.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => void choose(prediction)}
                >
                  <span className="fw-semibold">{prediction.mainText?.text ?? prediction.text.text}</span>
                  {prediction.secondaryText && <span className="d-block small">{prediction.secondaryText.text}</span>}
                </li>
              ))}
            </ul>
            <div className="card-footer small text-secondary text-end py-1">Powered by Google</div>
          </div>
        )}
      </div>
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
      <div className="visually-hidden" aria-live="polite">
        {status}
      </div>
    </div>
  );
});
