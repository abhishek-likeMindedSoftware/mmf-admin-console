import { isRouteErrorResponse, useRouteError } from 'react-router';
import { MAIN_CONTENT_ID } from '@/layout/SkipLink';

/**
 * The router's error boundary: an unexpected error while loading or rendering a page (for example, a page chunk that
 * failed to download after a release). Shows no internals; reloading fetches the current version.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  if (!notFound) console.error(error);

  return (
    <main id={MAIN_CONTENT_ID} className="mmf-auth">
      <div className="mmf-auth-main">
        <div className="card shadow-sm">
          <div className="card-body p-4">
            <h1 className="h4">{notFound ? 'We could not find that page.' : 'Something went wrong.'}</h1>
            <p className="text-secondary">
              {notFound
                ? 'Check the address and try again.'
                : 'Reload the page. If it keeps happening, contact the DHE help desk.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload the page
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
