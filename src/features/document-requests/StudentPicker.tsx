import { type DocumentRequestStudentDto, useDebouncedValue, useErrorMessage } from '@mmf/shared';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { useDocumentRequestStudentsQuery } from '@/api/documentRequestsApi';

/** The API shows this many students at most (ConsoleDocumentService.StudentOptionsMax); a full list means the search can narrow it. */
const LIST_LIMIT = 50;
const SEARCH_DELAY_MS = 300;

export interface StudentPickerProps {
  /** The chosen student's id, or empty. */
  value: string;
  onChange: (studentId: string) => void;
  error?: string;
  /** The college's short name for a college user; null for DHE staff. */
  college: string | null;
}

const labelOf = (student: DocumentRequestStudentDto) => `${student.name} (${student.detail})`;

/**
 * Choose the student for a document request in one field (the ARIA 1.2 combobox pattern). A college picks from the students who
 * claimed a spot there; DHE staff pick from every student. Typing a name or SASID narrows the list, arrow keys move through it,
 * Enter chooses and Escape closes the list without closing the panel around it. The API decides who is listed.
 */
export function StudentPicker({ value, onChange, error, college }: StudentPickerProps) {
  const messageFor = useErrorMessage();
  const id = useId();
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const optionId = (index: number) => `${id}-option-${String(index)}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<DocumentRequestStudentDto | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const students = useDocumentRequestStudentsQuery(query);

  // A value cleared by the form (for example after a reset) clears the shown student too.
  useEffect(() => {
    if (!value) setChosen(null);
  }, [value]);

  const options = students.data ?? [];
  const expanded = open && !chosen && options.length > 0;
  const count = options.length;
  const status = students.isFetching
    ? 'Loading students'
    : count === 0
      ? college && !query
        ? `No student has claimed a spot at ${college} yet.`
        : 'No students match.'
      : count >= LIST_LIMIT
        ? `Showing the first ${String(LIST_LIMIT)} students. Type a name${college ? '' : ' or SASID'} to narrow the list.`
        : `${String(count)} ${count === 1 ? 'student' : 'students'}.`;

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const choose = (student: DocumentRequestStudentDto) => {
    setChosen(student);
    onChange(student.studentId);
    close();
  };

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

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!expanded) {
          setOpen(true);
          return;
        }
        setActive((index) => (index + 1) % options.length);
        return;
      case 'ArrowUp':
        if (!expanded) return;
        event.preventDefault();
        setActive((index) => (index <= 0 ? options.length - 1 : index - 1));
        return;
      case 'Enter': {
        const student = expanded ? options[active] : undefined;
        if (!student) return;
        event.preventDefault();
        choose(student);
        return;
      }
      case 'Tab':
        close();
        return;
    }
  };

  const hint = college
    ? `Students who claimed a spot at ${college}. Type a name or claim number to narrow the list.`
    : 'Type a name or SASID, then choose a student.';

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        Student
      </label>
      <div id={hintId} className="form-text mt-0 mb-1">
        {hint}
      </div>
      <div className="position-relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={`form-control ${error ? 'is-invalid' : ''}`}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, error ? errorId : undefined].filter(Boolean).join(' ')}
          autoComplete="off"
          maxLength={100}
          placeholder="Search for a student"
          value={chosen ? labelOf(chosen) : search}
          onChange={(event) => {
            // Typing after a choice starts a new search and clears the chosen student.
            if (chosen) {
              setChosen(null);
              onChange('');
            }
            setSearch(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            if (!chosen) setOpen(true);
          }}
          onBlur={close}
          onKeyDown={onKeyDown}
        />
        <div className={`mmf-address-suggestions card shadow-sm ${expanded ? '' : 'd-none'}`}>
          {/* The combobox pattern: the input owns the keyboard, the list is its popup. */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role */}
          <ul id={listId} role="listbox" aria-label="Students" className="list-group list-group-flush mb-0">
            {options.map((student, index) => (
              // The keyboard works on the input (aria-activedescendant), so an option takes clicks only.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={student.studentId}
                id={optionId(index)}
                // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
                role="option"
                tabIndex={-1}
                aria-selected={index === active}
                className={`list-group-item list-group-item-action mmf-address-option ${index === active ? 'active' : ''}`}
                // Keep focus in the input so blur does not close the list before the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(student)}
              >
                {labelOf(student)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
      <p className="small text-secondary mt-1 mb-0" role="status" aria-live="polite">
        {students.error ? messageFor(students.error) : chosen ? `${chosen.name} chosen.` : status}
      </p>
    </div>
  );
}
