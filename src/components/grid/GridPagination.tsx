import { useId } from 'react';
import { formatNumber } from '@mmf/shared';
import { PAGE_SIZES } from './gridQuery';

interface GridPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  label: string;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

/** Up to seven page buttons around the current page, with the first and last always reachable. */
function pageList(page: number, pages: number): (number | 'gap')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const middle = [page - 1, page, page + 1].filter((n) => n > 1 && n < pages);
  const low = middle[0] ?? pages;
  const high = middle.at(-1) ?? 1;
  return [1, ...(low > 2 ? ['gap' as const] : []), ...middle, ...(high < pages - 1 ? ['gap' as const] : []), pages];
}

export function GridPagination({ page, pageSize, totalCount, label, onPage, onPageSize }: GridPaginationProps) {
  const sizeId = useId();
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));
  const first = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(totalCount, page * pageSize);

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 px-3 py-2 border-top">
      <div className="d-flex align-items-center gap-2">
        <label htmlFor={sizeId} className="text-secondary small mb-0">
          Rows per page
        </label>
        <select
          id={sizeId}
          className="form-select form-select-sm w-auto"
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value))}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span className="text-secondary small" aria-live="polite">
          {formatNumber(first)} to {formatNumber(last)} of {formatNumber(totalCount)}
        </span>
      </div>
      <nav aria-label={`${label} pages`}>
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => onPage(page - 1)}
            >
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
          </li>
          {pageList(page, pages).map((item, index) =>
            item === 'gap' ? (
              <li key={`gap-${index}`} className="page-item disabled">
                <span className="page-link">…</span>
              </li>
            ) : (
              <li key={item} className={`page-item ${item === page ? 'active' : ''}`}>
                <button
                  type="button"
                  className="page-link"
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? 'page' : undefined}
                  onClick={() => onPage(item)}
                >
                  {item}
                </button>
              </li>
            ),
          )}
          <li className={`page-item ${page >= pages ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link"
              aria-label="Next page"
              disabled={page >= pages}
              onClick={() => onPage(page + 1)}
            >
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
