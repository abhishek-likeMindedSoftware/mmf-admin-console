import { PageHeader, SectionCard } from '@mmf/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import type { HubSection } from './hubs';

export interface HubPageProps {
  title: string;
  subtitle: string;
  sections: readonly HubSection[];
  /** Buttons in the page header, such as Seed missing content. */
  actions?: ReactNode;
}

/** A landing page that links to a group of pages, showing only the sections and links the role can open. */
export function HubPage({ title, subtitle, sections, actions }: HubPageProps) {
  const allowed = useCan();
  const visible = sections
    .map((section) => ({ ...section, links: section.links.filter((link) => allowed(link.permission)) }))
    .filter((section) => section.links.length > 0);
  const columnClass = visible.length > 1 ? 'col-12 col-xl-6' : 'col-12';

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: title }]}
        actions={actions}
      />
      <div className="row g-4">
        {visible.map((section) => (
          <div key={section.title} className={columnClass}>
            <SectionCard title={section.title} description={section.description} className="h-100">
              <ul className="list-unstyled mmf-link-list">
                {section.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="mmf-link-row">
                      <i className={`bi ${link.icon} mmf-link-row-icon`} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="d-block fw-semibold">{link.label}</span>
                        <span className="d-block small text-secondary">{link.description}</span>
                      </span>
                      <i className="bi bi-chevron-right ms-auto text-secondary" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
        ))}
      </div>
    </>
  );
}
