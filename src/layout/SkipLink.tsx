export const MAIN_CONTENT_ID = 'main-content';

/** The first focusable element on every page (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a href={`#${MAIN_CONTENT_ID}`} className="visually-hidden-focusable mmf-skip-link">
      Skip to main content
    </a>
  );
}
