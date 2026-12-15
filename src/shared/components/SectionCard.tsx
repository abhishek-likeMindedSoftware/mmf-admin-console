import { type ReactNode, useId } from 'react';

export interface SectionCardProps {
  title: string;
  description?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  /** A card inside another card (at most two deep): an h3 on a light background. */
  nested?: boolean;
  /** The page's single most important call-to-action card: a 4px accent left border. */
  accent?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** Everything below a PageHeader sits in SectionCards in a `row g-4` grid. A labelled region for screen readers. */
export function SectionCard({
  title,
  description,
  headerActions,
  footer,
  nested = false,
  accent = false,
  className = '',
  bodyClassName = '',
  children,
}: SectionCardProps) {
  const titleId = useId();
  const Heading = nested ? 'h3' : 'h2';
  const classes = ['card', nested ? 'bg-light border-0' : 'mmf-card', accent ? 'mmf-accent-card' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} aria-labelledby={titleId}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
          <div>
            <Heading id={titleId} className={nested ? 'h6 mb-1' : 'mmf-card-title mb-1'}>
              {title}
            </Heading>
            {description && <p className="text-secondary small mb-0">{description}</p>}
          </div>
          {headerActions && <div className="d-flex flex-wrap gap-2">{headerActions}</div>}
        </div>
        <div className={bodyClassName}>{children}</div>
      </div>
      {footer && <div className="card-footer bg-white">{footer}</div>}
    </section>
  );
}
