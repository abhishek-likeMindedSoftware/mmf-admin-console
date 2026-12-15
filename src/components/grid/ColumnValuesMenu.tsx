import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatNumber } from '@mmf/shared';
import { useGridValuesQuery } from '@/api/gridApi';
import { type GridState, toSearchParams, withoutField } from './gridQuery';
import { labelFor, setFieldFilters } from './gridFilters';
import type { GridColumn } from './types';

interface ColumnValuesMenuProps<T> {
  resource: string;
  column: GridColumn<T>;
  state: GridState;
  anchor: HTMLElement;
  onChange: (next: GridState) => void;
  onClose: () => void;
}

const MENU_WIDTH = 300;

/**
 * The funnel menu: sort, group by, and the column's values (with counts, from `/values`) to tick. Escape or a click
 * outside closes it and focus returns to the funnel button.
 */
export function ColumnValuesMenu<T>({ resource, column, state, anchor, onChange, onClose }: ColumnValuesMenuProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const query = toSearchParams(
    { ...state, page: 1, filters: withoutField(state.filters, column.field) },
    { field: column.field },
  );
  query.delete('page');
  query.delete('pageSize');
  query.delete('groupBy');
  const values = useGridValuesQuery({ resource, query: query.toString() });
  const current = state.filters.find((filter) => filter.field === column.field && filter.op === 'in')?.values ?? [];
  const [checked, setChecked] = useState(() => new Set(current));
  const [search, setSearch] = useState('');

  const rect = anchor.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8));

  const close = () => {
    onClose();
    anchor.focus();
  };

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, button')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !anchor.contains(target)) onClose();
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
      anchor.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [anchor, onClose]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (values.data ?? []).filter((item) => !term || item.label.toLowerCase().includes(term));
  }, [values.data, search]);

  const toggle = (value: string) =>
    setChecked((set) => {
      const next = new Set(set);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });

  const apply = (next: GridState) => {
    onChange(next);
    close();
  };

  const sortBy = (desc: boolean) => apply({ ...state, page: 1, sort: [{ field: column.field, desc }] });
  const allShown = shown.length > 0 && shown.every((item) => checked.has(item.value));

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Filter and sort ${column.header}`}
      className="mmf-grid-menu card shadow"
      style={{ top: rect.bottom + 4, left, width: MENU_WIDTH }}
    >
      <div className="card-body p-2">
        {column.sortable !== false && (
          <div className="d-flex gap-2 mb-2">
            <button type="button" className="btn btn-sm btn-light flex-fill" onClick={() => sortBy(false)}>
              <i className="bi bi-sort-up me-1" aria-hidden="true" />
              Sort ascending
            </button>
            <button type="button" className="btn btn-sm btn-light flex-fill" onClick={() => sortBy(true)}>
              <i className="bi bi-sort-down me-1" aria-hidden="true" />
              Sort descending
            </button>
          </div>
        )}
        {column.groupable && (
          <button
            type="button"
            className="btn btn-sm btn-light w-100 mb-2 text-start"
            onClick={() => apply({ ...state, page: 1, groupBy: state.groupBy === column.field ? null : column.field })}
          >
            <i className="bi bi-collection me-1" aria-hidden="true" />
            {state.groupBy === column.field ? 'Stop grouping' : 'Group by this column'}
          </button>
        )}
        {column.filter && (
          <>
            <label htmlFor={searchId} className="visually-hidden">
              Search {column.header} values
            </label>
            <input
              id={searchId}
              type="search"
              className="form-control form-control-sm mb-2"
              placeholder="Search values"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="mmf-grid-menu-values border rounded">
              {values.isLoading && <p className="text-secondary small p-2 mb-0">Loading values</p>}
              {values.isError && <p className="text-danger small p-2 mb-0">We could not load the values.</p>}
              {values.data && shown.length === 0 && <p className="text-secondary small p-2 mb-0">No values</p>}
              {shown.length > 0 && (
                <div className="form-check px-2 py-1 border-bottom mb-0">
                  <input
                    id={`${searchId}-all`}
                    type="checkbox"
                    className="form-check-input ms-0 me-2"
                    checked={allShown}
                    onChange={() =>
                      setChecked((set) => {
                        const next = new Set(set);
                        for (const item of shown) {
                          if (allShown) next.delete(item.value);
                          else next.add(item.value);
                        }
                        return next;
                      })
                    }
                  />
                  <label htmlFor={`${searchId}-all`} className="form-check-label fw-semibold">
                    Select all
                  </label>
                </div>
              )}
              {shown.map((item, index) => (
                <div key={item.value} className="form-check d-flex align-items-center px-2 py-1 mb-0">
                  <input
                    id={`${searchId}-${index}`}
                    type="checkbox"
                    className="form-check-input ms-0 me-2"
                    checked={checked.has(item.value)}
                    onChange={() => toggle(item.value)}
                  />
                  <label htmlFor={`${searchId}-${index}`} className="form-check-label flex-grow-1">
                    {labelFor(column, item.value) || item.label}
                  </label>
                  <span className="text-secondary small">{formatNumber(item.count)}</span>
                </div>
              ))}
            </div>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={current.length === 0 && !state.filters.some((filter) => filter.field === column.field)}
                onClick={() => apply(setFieldFilters(state, column.field, []))}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() =>
                  apply(
                    setFieldFilters(
                      state,
                      column.field,
                      checked.size ? [{ field: column.field, op: 'in', values: [...checked] }] : [],
                    ),
                  )
                }
              >
                Apply
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
