import { type ReactNode } from 'react';
import { Link } from 'react-router';
import { useDocumentTitle } from '../hooks/documentTitle';

export interface Breadcrumb {
  label: string;
  to?: string;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  breadcrumbs?: Breadcrumb[];
  actions?: ReactNode;
}

/** The first thing on every page, and the page's only h1. Also sets the browser tab title. */
export function PageHeader({ title, subtitle, breadcrumbs, actions }: PageHeaderProps) {
  useDocumentTitle(title);

  return (
    <header className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb mb-1 small">
              {breadcrumbs.map((crumb) => (
                <li
                  key={`${crumb.label}-${crumb.to ?? ''}`}
                  className={`breadcrumb-item ${crumb.to ? '' : 'active'}`.trim()}
                  aria-current={crumb.to ? undefined : 'page'}
                >
                  {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="mmf-page-title mb-1">{title}</h1>
        {subtitle && <p className="text-secondary mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
