import { DateInput, isIsoDate } from '@mmf/shared';
import { useEffect, useState } from 'react';
import type { GridFilter, GridState } from './gridQuery';
import { filterRowValue, labelFor, setFieldFilters } from './gridFilters';
import type { GridColumn } from './types';

const TYPING_DELAY_MS = 400;

interface FilterRowCellProps<T> {
  column: GridColumn<T>;
  state: GridState;
  onChange: (next: GridState) => void;
  onOpenValues: (column: GridColumn<T>, anchor: HTMLElement) => void;
}

const rowFilters = (field: string, kind: GridColumn<unknown>['filter'], value: string): GridFilter[] => {
  if (!value) return [];
  if (kind === 'number') return [{ field, op: 'eq', values: [value] }];
  if (kind === 'date')
    return [
      { field, op: 'gte', values: [value] },
      { field, op: 'lte', values: [value] },
    ];
  return [{ field, op: 'contains', values: [value] }];
};

/** The filter row input for one column: text contains, number equals, date on the day, or the values menu. */
export function FilterRowCell<T>({ column, state, onChange, onOpenValues }: FilterRowCellProps<T>) {
  const applied = filterRowValue(state, column.field);
  const [text, setText] = useState(applied);

  useEffect(() => setText(applied), [applied]);

  useEffect(() => {
    if (column.filter === 'values' || text === applied) return;
    const timer = window.setTimeout(
      () => onChange(setFieldFilters(state, column.field, rowFilters(column.field, column.filter, text.trim()))),
      column.filter === 'date' ? 0 : TYPING_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [text, applied, column.field, column.filter, state, onChange]);

  const label = `Filter ${column.header}`;

  if (column.filter === 'values') {
    const chosen = state.filters.find((filter) => filter.field === column.field && filter.op === 'in')?.values ?? [];
    const summary = chosen.map((value) => labelFor(column, value)).join(', ');
    return (
      <button
        type="button"
        className="form-select form-select-sm text-start text-truncate"
        aria-label={summary ? `${label}: ${summary}` : label}
        onClick={(event) => onOpenValues(column, event.currentTarget)}
      >
        {summary || <span className="text-secondary">All</span>}
      </button>
    );
  }

  if (column.filter === 'date') {
    // Filters only on a whole date (or clears when emptied); a half-typed date waits.
    return (
      <DateInput
        compact
        aria-label={label}
        pickerLabel={`Choose a date for ${column.header}`}
        value={text}
        onChange={(next) => {
          if (next === '' || isIsoDate(next)) setText(next);
        }}
      />
    );
  }

  return (
    <input
      type={column.filter === 'number' ? 'number' : 'search'}
      className="form-control form-control-sm"
      aria-label={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
