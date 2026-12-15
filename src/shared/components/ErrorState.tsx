import { useErrorMessage } from '../errors/errorMessages';

export interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

/** A failed load: the message for the error code (section 8.5) and a retry button. */
export function ErrorState({ error, title = 'We could not load this', onRetry }: ErrorStateProps) {
  const messageFor = useErrorMessage();

  return (
    <div role="alert" className="alert alert-danger d-flex flex-wrap align-items-start gap-3 mb-0">
      <i className="bi bi-x-octagon-fill fs-5" aria-hidden="true" />
      <div className="flex-grow-1">
        <p className="fw-semibold mb-1">{title}</p>
        <p className="mb-0">{messageFor(error)}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-outline-danger" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
