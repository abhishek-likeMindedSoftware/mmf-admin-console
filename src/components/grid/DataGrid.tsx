import {
  type DragEvent,
  Fragment,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Link } from 'react-router';
import { DropdownMenu, EmptyState, ErrorState, formatNumber, LoadingPlaceholder } from '@mmf/shared';
import { useAppSelector } from '@/app/hooks';
import { downloadGridExport, useGridPageQuery } from '@/api/gridApi';
import { selectSession } from '@/auth/sessionSlice';
import { ColumnValuesMenu } from './ColumnValuesMenu';
import { FilterRowCell } from './FilterRowCell';
import { GridPagination } from './GridPagination';
import { describeFilters, labelFor, setFieldFilters } from './gridFilters';
import { emptyGridState, type GridState, toSearchParams } from './gridQuery';
import { SavedViewsMenu } from './SavedViewsMenu';
import { loadViews, storeViews } from './savedViews';
import type { GridColumn, GridToolbarContext, GridView } from './types';
import { useGridState } from './useGridState';

const SEARCH_DELAY_MS = 300;
const DRAG_TYPE = 'application/x-mmf-grid-column';

export interface DataGridProps<T> {
  /** The API resource: `GET /console/{resource}`, with `/values` and `/export`. */
  resource: string;
  /** The table caption (read by screen readers) and the export and pages labels. */
  label: string;
  columns: GridColumn<T>[];
  rowKey: (row: T) => string;
  /** Sort and page size when the URL has none. Views carry filters. */
  defaultState?: Partial<GridState>;
  views?: GridView[];
  /** Buttons before the search box; they get the selected rows. */
  toolbar?: (context: GridToolbarContext<T>) => ReactNode;
  selectable?: boolean;
  /** Makes the first column a link to the row's page. */
  rowHref?: (row: T) => string;
  searchPlaceholder?: string;
  exportable?: boolean;
  /** Keep the state in the page URL (default). Turn off for a second grid on the page. */
  syncUrl?: boolean;
  emptyTitle?: string;
}

const NO_DEFAULTS: Partial<GridState> = {};
const NO_VIEWS: GridView[] = [];

/**
 * The console's grid (DHE_CONSOLE_PLAN.md section 8.1): everything runs on the server (paging, sort, search, filters,
 * grouping and export), so it works the same for 40 rows or 400,000. State lives in the URL.
 */
export function DataGrid<T>({
  resource,
  label,
  columns,
  rowKey,
  defaultState = NO_DEFAULTS,
  views = NO_VIEWS,
  toolbar,
  selectable = false,
  rowHref,
  searchPlaceholder = 'Search',
  exportable = true,
  syncUrl = true,
  emptyTitle = 'No rows match',
}: DataGridProps<T>) {
  const [state, setState] = useGridState(defaultState, syncUrl);
  const base = useMemo(() => emptyGridState(defaultState), [defaultState]);
  const userId = useAppSelector(selectSession).user?.userId ?? 'anonymous';
  const query = useMemo(() => toSearchParams(state).toString(), [state]);
  const result = useGridPageQuery({ resource, query });
  const rows = (result.data?.items ?? []) as T[];
  const totalCount = result.data?.totalCount ?? 0;

  const [search, setSearch] = useState(state.q);
  const [menu, setMenu] = useState<{ column: GridColumn<T>; anchor: HTMLElement } | null>(null);
  const [selected, setSelected] = useState<Map<string, T>>(() => new Map());
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [myViews, setMyViews] = useState<GridView[]>(() => loadViews(userId, resource));
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Selection belongs to one result set: a new search or filter clears it.
  const filterKey = JSON.stringify([state.q, state.filters]);
  useEffect(() => setSelected(new Map()), [filterKey]);
  useEffect(() => setSearch(state.q), [state.q]);
  useEffect(() => {
    if (search.trim() === state.q.trim()) return;
    const timer = window.setTimeout(() => setState({ ...state, q: search, page: 1 }), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search, state, setState]);

  const update = useCallback((next: GridState) => setState(next), [setState]);
  const closeMenu = useCallback(() => setMenu(null), []);
  const openValues = useCallback((column: GridColumn<T>, anchor: HTMLElement) => setMenu({ column, anchor }), []);

  const onSort = (column: GridColumn<T>, event: MouseEvent) => {
    const existing = state.sort.find((s) => s.field === column.field);
    const next = !existing ? { field: column.field, desc: false } : !existing.desc ? { ...existing, desc: true } : null;
    const others = event.shiftKey ? state.sort.filter((s) => s.field !== column.field) : [];
    const sort = next
      ? event.shiftKey && existing
        ? state.sort.map((s) => (s.field === column.field ? next : s))
        : [...others, next]
      : others;
    update({ ...state, page: 1, sort });
  };

  const groupColumn = columns.find((column) => column.field === state.groupBy);
  const groupCounts = new Map((result.data?.groups ?? []).map((group) => [group.value, group.count]));
  const filtersShown = describeFilters(state.filters, columns);
  const pageKeys = rows.map(rowKey);
  const allOnPage = pageKeys.length > 0 && pageKeys.every((key) => selected.has(key));
  const span = columns.length + (selectable ? 1 : 0);

  const toggleRow = (row: T) =>
    setSelected((map) => {
      const next = new Map(map);
      const key = rowKey(row);
      if (next.has(key)) next.delete(key);
      else next.set(key, row);
      return next;
    });

  const togglePage = () =>
    setSelected((map) => {
      const next = new Map(map);
      for (const row of rows) {
        if (allOnPage) next.delete(rowKey(row));
        else next.set(rowKey(row), row);
      }
      return next;
    });

  const runExport = async (format: 'csv' | 'xlsx') => {
    setExportError(null);
    setExporting(true);
    const exportQuery = toSearchParams(state, {
      format,
      columns: columns.flatMap((column) => column.exportFields ?? [column.field]).join(','),
    });
    exportQuery.delete('page');
    exportQuery.delete('pageSize');
    exportQuery.delete('groupBy');
    try {
      await downloadGridExport(resource, exportQuery.toString(), `${resource}.${format}`);
    } catch {
      setExportError('We could not export these rows. Narrow the filters and try again.');
    } finally {
      setExporting(false);
    }
  };

  const saveMyViews = (next: GridView[]) => {
    setMyViews(next);
    storeViews(userId, resource, next);
  };

  const onDropGroup = (event: DragEvent) => {
    event.preventDefault();
    const field = event.dataTransfer.getData(DRAG_TYPE);
    if (columns.some((column) => column.field === field && column.groupable))
      update({ ...state, page: 1, groupBy: field });
  };

  const cell = (column: GridColumn<T>, row: T, index: number) => {
    const content = column.render ? column.render(row) : (column.value?.(row) ?? '');
    return index === 0 && rowHref ? (
      <Link to={rowHref(row)} className="fw-semibold">
        {content}
      </Link>
    ) : (
      content
    );
  };

  const groupValue = (row: T) => String(groupColumn?.value?.(row) ?? '');
  let lastGroup: string | null = null;

  return (
    <div className="card mmf-grid">
      <div className="d-flex flex-wrap align-items-center gap-2 p-2 border-bottom">
        {toolbar?.({
          selected: [...selected.values()],
          clearSelection: () => setSelected(new Map()),
          refresh: () => void result.refetch(),
        })}
        <button
          type="button"
          className="btn btn-light btn-sm"
          onClick={() => void result.refetch()}
          disabled={result.isFetching}
        >
          <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
          Refresh
        </button>
        {exportable && (
          <DropdownMenu
            label="Export"
            align="start"
            toggleClassName="btn btn-light btn-sm"
            toggle={
              <>
                <i className="bi bi-download me-1" aria-hidden="true" />
                {exporting ? 'Exporting' : 'Export'}
              </>
            }
            entries={[
              {
                type: 'item',
                key: 'csv',
                label: 'CSV file',
                icon: 'bi-filetype-csv',
                onSelect: () => void runExport('csv'),
              },
              {
                type: 'item',
                key: 'xlsx',
                label: 'Excel file',
                icon: 'bi-file-earmark-excel',
                onSelect: () => void runExport('xlsx'),
              },
            ]}
          />
        )}
        <SavedViewsMenu
          state={state}
          base={base}
          systemViews={views}
          myViews={myViews}
          onApply={(view) => update({ ...base, ...view.state, page: 1, pageSize: state.pageSize })}
          onSave={(name) =>
            saveMyViews([
              ...myViews,
              {
                key: crypto.randomUUID(),
                label: name,
                state: { sort: state.sort, q: state.q, filters: state.filters, groupBy: state.groupBy },
              },
            ])
          }
          onDelete={(key) => saveMyViews(myViews.filter((view) => view.key !== key))}
        />
        <div className="ms-auto mmf-grid-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            className="form-control form-control-sm"
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {exportError && (
        <div role="alert" className="alert alert-danger m-2 mb-0 py-2">
          {exportError}
        </div>
      )}

      {columns.some((column) => column.groupable) && (
        // A drop target for mouse users; the keyboard path is "Group by this column" in each column menu.
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
          className="mmf-grid-groupbar px-3 py-2 border-bottom small text-secondary"
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDropGroup}
        >
          {groupColumn ? (
            <span className="badge text-bg-light border d-inline-flex align-items-center gap-1">
              Grouped by {groupColumn.header}
              <button
                type="button"
                className="btn btn-sm p-0 border-0"
                aria-label={`Stop grouping by ${groupColumn.header}`}
                onClick={() => update({ ...state, page: 1, groupBy: null })}
              >
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            </span>
          ) : (
            'Drag a column header here to group by that column, or use the column menu.'
          )}
        </div>
      )}

      <div className="mmf-grid-body position-relative">
        {result.isFetching && !result.isLoading && (
          <div className="mmf-grid-overlay" aria-hidden="true">
            <div className="spinner-border text-primary" />
          </div>
        )}
        <table className="table table-hover align-middle mb-0" aria-busy={result.isFetching}>
          <caption className="visually-hidden">{label}</caption>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className="mmf-grid-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    aria-label="Select all rows on this page"
                    checked={allOnPage}
                    onChange={togglePage}
                    disabled={rows.length === 0}
                  />
                </th>
              )}
              {columns.map((column, index) => {
                const sortIndex = state.sort.findIndex((s) => s.field === column.field);
                const sort = state.sort[sortIndex];
                const filtered = state.filters.some((filter) => filter.field === column.field);
                return (
                  <th
                    key={column.field}
                    scope="col"
                    className={`${index === 0 ? 'mmf-grid-frozen' : ''} ${column.align === 'end' ? 'text-end' : ''}`}
                    style={column.width ? { minWidth: column.width } : undefined}
                    aria-sort={sort && sortIndex === 0 ? (sort.desc ? 'descending' : 'ascending') : undefined}
                    draggable={column.groupable}
                    onDragStart={(event) => event.dataTransfer.setData(DRAG_TYPE, column.field)}
                  >
                    <div className="d-flex align-items-center gap-1">
                      {column.sortable === false ? (
                        <span>{column.header}</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-link p-0 text-reset text-decoration-none fw-semibold"
                          title="Click to sort. Shift-click to add a sort level."
                          onClick={(event) => onSort(column, event)}
                        >
                          {column.header}
                          {sort && (
                            <i
                              className={`bi ${sort.desc ? 'bi-caret-down-fill' : 'bi-caret-up-fill'} ms-1`}
                              aria-hidden="true"
                            />
                          )}
                          {sort && state.sort.length > 1 && <sup className="ms-1">{sortIndex + 1}</sup>}
                        </button>
                      )}
                      {(column.filter || column.groupable) && (
                        <button
                          type="button"
                          className={`btn btn-sm p-0 ms-auto border-0 ${filtered ? 'text-primary' : 'text-secondary'}`}
                          aria-label={`Filter and sort ${column.header}${filtered ? ' (filtered)' : ''}`}
                          aria-haspopup="dialog"
                          onClick={(event) =>
                            setMenu(menu?.column === column ? null : { column, anchor: event.currentTarget })
                          }
                        >
                          <i className={`bi ${filtered ? 'bi-funnel-fill' : 'bi-funnel'}`} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
            {columns.some((column) => column.filter) && (
              <tr className="mmf-grid-filter-row">
                {selectable && <td className="mmf-grid-check" />}
                {columns.map((column, index) => (
                  <td key={column.field} className={index === 0 ? 'mmf-grid-frozen' : undefined}>
                    {column.filter && (
                      <FilterRowCell column={column} state={state} onChange={update} onOpenValues={openValues} />
                    )}
                  </td>
                ))}
              </tr>
            )}
          </thead>
          <tbody>
            {result.isLoading && (
              <tr>
                <td colSpan={span}>
                  <LoadingPlaceholder label={`Loading ${label.toLowerCase()}`} />
                </td>
              </tr>
            )}
            {result.isError && (
              <tr>
                <td colSpan={span}>
                  <ErrorState error={result.error} onRetry={() => void result.refetch()} />
                </td>
              </tr>
            )}
            {result.isSuccess && rows.length === 0 && (
              <tr>
                <td colSpan={span}>
                  <EmptyState
                    title={emptyTitle}
                    description="Change the search or filters to see more."
                    icon="bi-search"
                  />
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const key = rowKey(row);
              const group = groupColumn ? groupValue(row) : null;
              const header = group !== null && group !== lastGroup;
              lastGroup = group;
              const hidden = group !== null && collapsed.has(group);
              return (
                <Fragment key={key}>
                  {header && groupColumn && (
                    <tr className="mmf-grid-group">
                      <th scope="rowgroup" colSpan={span}>
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 text-reset text-decoration-none fw-semibold"
                          aria-expanded={!hidden}
                          onClick={() =>
                            setCollapsed((set) => {
                              const next = new Set(set);
                              if (next.has(group)) next.delete(group);
                              else next.add(group);
                              return next;
                            })
                          }
                        >
                          <i
                            className={`bi ${hidden ? 'bi-chevron-right' : 'bi-chevron-down'} me-2`}
                            aria-hidden="true"
                          />
                          {groupColumn.header}: {group ? labelFor(groupColumn, group) : '(Blank)'}
                          <span className="text-secondary fw-normal ms-2">
                            {formatNumber(groupCounts.get(group) ?? 0)} rows
                          </span>
                        </button>
                      </th>
                    </tr>
                  )}
                  {!hidden && (
                    <tr className={selected.has(key) ? 'table-active' : undefined}>
                      {selectable && (
                        <td className="mmf-grid-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            aria-label={`Select row ${String(columns[0]?.value?.(row) ?? key)}`}
                            checked={selected.has(key)}
                            onChange={() => toggleRow(row)}
                          />
                        </td>
                      )}
                      {columns.map((column, index) => (
                        <td
                          key={column.field}
                          className={`${index === 0 ? 'mmf-grid-frozen' : ''} ${column.align === 'end' ? 'text-end' : ''}`}
                        >
                          {cell(column, row, index)}
                        </td>
                      ))}
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {filtersShown.length > 0 && (
        <div className="d-flex flex-wrap align-items-center gap-2 px-3 py-2 border-top bg-light small">
          <i className="bi bi-funnel-fill text-primary" aria-hidden="true" />
          {filtersShown.map((item, index) => (
            <span key={item.field} className="d-inline-flex align-items-center gap-1">
              {index > 0 && <span className="text-secondary">and</span>}
              <span className="badge text-bg-light border d-inline-flex align-items-center gap-1 fw-normal">
                {item.text}
                <button
                  type="button"
                  className="btn btn-sm p-0 border-0"
                  aria-label={`Remove filter: ${item.text}`}
                  onClick={() => update(setFieldFilters(state, item.field, []))}
                >
                  <i className="bi bi-x" aria-hidden="true" />
                </button>
              </span>
            </span>
          ))}
          <button
            type="button"
            className="btn btn-link btn-sm ms-auto"
            onClick={() => update({ ...state, page: 1, filters: [] })}
          >
            Clear filter
          </button>
        </div>
      )}

      <div className="d-flex flex-wrap align-items-center">
        {selectable && (
          <span className="small text-secondary ps-3" aria-live="polite">
            {formatNumber(selected.size)} of {formatNumber(totalCount)} selected
          </span>
        )}
        <div className="flex-grow-1">
          <GridPagination
            page={state.page}
            pageSize={state.pageSize}
            totalCount={totalCount}
            label={label}
            onPage={(page) => update({ ...state, page })}
            onPageSize={(pageSize) => update({ ...state, page: 1, pageSize })}
          />
        </div>
      </div>

      {menu && (
        <ColumnValuesMenu
          key={menu.column.field}
          resource={resource}
          column={menu.column}
          state={state}
          anchor={menu.anchor}
          onChange={update}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
