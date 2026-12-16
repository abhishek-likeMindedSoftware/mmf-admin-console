interface PagerProps {
  /** The accessible name of the navigation, for example "History pages". */
  label: string;
  page: number;
  pages: number;
  busy: boolean;
  onPage: (page: number) => void;
}

/** Newer and Older buttons for a list that is paged on the server, newest first. Renders nothing for a single page. */
export function Pager({ label, page, pages, busy, onPage }: PagerProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="d-flex align-items-center justify-content-end gap-2 mt-3">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        disabled={page <= 1 || busy}
        onClick={() => onPage(page - 1)}
      >
        Newer
      </button>
      <span className="small" aria-live="polite">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        disabled={page >= pages || busy}
        onClick={() => onPage(page + 1)}
      >
        Older
      </button>
    </nav>
  );
}
