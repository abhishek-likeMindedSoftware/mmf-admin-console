import { type ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  /** A Bootstrap Icons class, such as `bi-inbox`. */
  icon?: string;
  action?: ReactNode;
}

/** What a list or panel shows when there is nothing in it. */
export function EmptyState({ title, description, icon = 'bi-inbox', action }: EmptyStateProps) {
  return (
    <div className="text-center py-5 px-3">
      <i className={`bi ${icon} display-6 text-secondary`} aria-hidden="true" />
      <p className="h6 mt-3 mb-1">{title}</p>
      {description && <p className="text-secondary mb-0">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
