import { type FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { studentSearchPath } from '@/app/paths';

/** Staff search by name, SASID, email or claim number: Enter opens Students & Profiles with the quick search set. */
export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const id = useId();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (text) void navigate(studentSearchPath(text));
  };

  return (
    <form role="search" className="mmf-global-search" onSubmit={onSubmit}>
      <label htmlFor={id} className="visually-hidden">
        Search students by name, SASID, email or claim number
      </label>
      <i className="bi bi-search mmf-global-search-icon" aria-hidden="true" />
      <input
        id={id}
        type="search"
        className="form-control"
        placeholder="Search students, SASID, claims"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={150}
        enterKeyHint="search"
      />
    </form>
  );
}
