import {
  EmptyState,
  ErrorState,
  LoadingPlaceholder,
  PageHeader,
  type ProfileSectionAdminDto,
  SectionCard,
  ToneBadge,
} from '@mmf/shared';
import { Fragment, useId, useState } from 'react';
import { Link } from 'react-router';
import { useProfileQuestionsQuery, useProfileSectionsQuery } from '@/api/profileTemplatesApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { QuestionOffcanvas } from './QuestionOffcanvas';
import { SectionOffcanvas } from './SectionOffcanvas';
import { SectionPanel } from './SectionPanel';

type Panel =
  | { kind: 'add' }
  | { kind: 'addSub'; parent: ProfileSectionAdminDto }
  | { kind: 'edit'; section: ProfileSectionAdminDto }
  | { kind: 'addQuestion'; section: ProfileSectionAdminDto };

/**
 * `/profile-sections` Section Library (plan section 11): the shared sections templates place, with their questions and
 * rules. Program and Super Administrators edit; other staff read. A change shows in every template using the section.
 */
export function SectionLibraryPage() {
  const sections = useProfileSectionsQuery();
  const questions = useProfileQuestionsQuery();
  const canEdit = useCan()('profileTemplates.edit');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [search, setSearch] = useState('');
  const searchId = useId();
  const close = () => setPanel(null);

  const all = sections.data?.items ?? [];
  const byId = new Map(all.map((item) => [item.id, item]));
  const term = search.trim().toLowerCase();
  const matches = (item: ProfileSectionAdminDto) =>
    !term || item.title.toLowerCase().includes(term) || item.sectionKey.includes(term);
  const topLevel = all.filter(
    (item) =>
      item.parentSectionId === null &&
      (matches(item) ||
        item.subSectionIds.some((id) => {
          const sub = byId.get(id);
          return !!sub && matches(sub);
        })),
  );
  const selected = (selectedId ? byId.get(selectedId) : undefined) ?? topLevel[0];
  const group = selected
    ? (() => {
        const top = selected.parentSectionId ? byId.get(selected.parentSectionId) : selected;
        return top
          ? [top, ...top.subSectionIds.map((id) => byId.get(id)).filter((sub) => sub !== undefined)]
          : [selected];
      })()
    : [];

  const pick = (item: ProfileSectionAdminDto, sub: boolean) => (
    <button
      type="button"
      className={`btn text-start w-100 mmf-section-pick ${selected?.id === item.id ? 'btn-light border-primary' : 'btn-link text-body'} ${sub ? 'ps-4' : ''}`}
      aria-pressed={selected?.id === item.id}
      onClick={() => setSelectedId(item.id)}
    >
      <span className="d-block fw-semibold">
        {sub && <i className="bi bi-arrow-return-right me-1" aria-hidden="true" />}
        {item.title}
        {!item.isActive && <span className="badge text-bg-light ms-2">Inactive</span>}
      </span>
      <span className="d-block small text-secondary">
        <span className="font-monospace">{item.sectionKey}</span> · used in {item.usedInTemplates.length}{' '}
        {item.usedInTemplates.length === 1 ? 'template' : 'templates'}
      </span>
    </button>
  );

  return (
    <>
      <PageHeader
        title="Section Library"
        subtitle="Sections are shared: a change shows in every template that uses the section."
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: 'Section Library' },
        ]}
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setPanel({ kind: 'add' })}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add section
            </button>
          )
        }
      />
      {sections.isLoading || questions.isLoading ? (
        <LoadingPlaceholder label="Loading the section library" lines={6} />
      ) : sections.error || questions.error ? (
        <ErrorState
          error={sections.error ?? questions.error}
          onRetry={() => {
            void sections.refetch();
            void questions.refetch();
          }}
        />
      ) : (
        <div className="row g-4">
          <div className="col-12 col-xl-4">
            <SectionCard title="Sections">
              <label htmlFor={searchId} className="visually-hidden">
                Search sections
              </label>
              <input
                id={searchId}
                type="search"
                className="form-control mb-3"
                placeholder="Search by title or key"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {topLevel.length === 0 ? (
                <p className="text-secondary mb-0">No sections match.</p>
              ) : (
                <ul className="list-unstyled d-grid gap-2 mb-0">
                  {topLevel.map((item) => (
                    <Fragment key={item.id}>
                      <li>{pick(item, false)}</li>
                      {item.subSectionIds.map((id) => {
                        const sub = byId.get(id);
                        return sub && <li key={id}>{pick(sub, true)}</li>;
                      })}
                    </Fragment>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
          <div className="col-12 col-xl-8 d-grid gap-4 align-content-start">
            {selected ? (
              <>
                <SectionCard title="Used in">
                  {selected.usedInTemplates.length === 0 ? (
                    <p className="text-secondary mb-0">No template uses this section yet.</p>
                  ) : (
                    <ul className="list-inline mb-0">
                      {selected.usedInTemplates.map((use) => (
                        <li key={use.id} className="list-inline-item me-3">
                          <Link to={paths.profileTemplate(use.id)}>
                            {use.code} v{use.version}
                          </Link>{' '}
                          <ToneBadge tone={use.status === 'Published' ? 'success' : 'secondary'} label={use.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </SectionCard>
                <SectionPanel
                  key={selected.id}
                  section={selected}
                  questions={questions.data?.items ?? []}
                  formSections={group}
                  templateId={null}
                  claimQuestions={false}
                  editable={canEdit}
                  onEdit={() => setPanel({ kind: 'edit', section: selected })}
                  onAddSubSection={
                    selected.parentSectionId === null ? () => setPanel({ kind: 'addSub', parent: selected }) : null
                  }
                  onAddQuestion={() => setPanel({ kind: 'addQuestion', section: selected })}
                />
              </>
            ) : (
              <EmptyState title="No sections yet" icon="bi-collection" />
            )}
          </div>
        </div>
      )}
      {(panel?.kind === 'add' || panel?.kind === 'addSub' || panel?.kind === 'edit') && (
        <SectionOffcanvas
          template={null}
          section={panel.kind === 'edit' ? panel.section : null}
          parent={panel.kind === 'addSub' ? panel.parent : null}
          onDone={(id) => {
            setSelectedId(id);
            close();
          }}
          onClose={close}
        />
      )}
      {panel?.kind === 'addQuestion' && <QuestionOffcanvas section={panel.section} onClose={close} />}
    </>
  );
}
