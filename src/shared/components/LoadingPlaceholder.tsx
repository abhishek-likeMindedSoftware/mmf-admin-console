export interface LoadingPlaceholderProps {
  /** Announced to screen readers. */
  label?: string;
  /** How many placeholder lines to draw. */
  lines?: number;
}

const WIDTHS = ['100%', '92%', '84%', '96%', '76%'];

/** Placeholder lines while data loads, announced once through a polite live region. */
export function LoadingPlaceholder({ label = 'Loading', lines = 3 }: LoadingPlaceholderProps) {
  return (
    <div role="status" aria-live="polite" className="placeholder-glow py-2">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          className="placeholder mmf-placeholder-line bg-secondary"
          style={{ width: WIDTHS[index % WIDTHS.length] }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
