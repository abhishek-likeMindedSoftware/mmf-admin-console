import {
  DateText,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  type ProfileSectionAdminDto,
  type ProfileTemplateDetailDto,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useLookupsQuery } from '@/api/adminApi';
import {
  useNewProfileTemplateVersionMutation,
  useProfileTemplateProblemsQuery,
  useProfileTemplateQuery,
  usePublishProfileTemplateMutation,
  useRetireProfileTemplateMutation,
  useUpdateProfileTemplateMutation,
} from '@/api/profileTemplatesApi';
import { paths, type TemplateTab } from '@/app/paths';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { HistoryTab } from './HistoryTab';
import { audienceLabels, collegeLabel, purposeLabels, termLabel } from './labels';
import { QuestionOffcanvas } from './QuestionOffcanvas';
import { SectionOffcanvas } from './SectionOffcanvas';
import { SectionPanel } from './SectionPanel';
import { TemplateOffcanvas } from './TemplateOffcanvas';
import { TemplatePreview } from './TemplatePreview';
import { move, placedSectionIds, templateBody } from './templateBody';

const tabs: { value: TemplateTab; label: string }[] = [
  { value: 'build', label: 'Build' },
  { value: 'preview', label: 'Preview' },
  { value: 'versions', label: 'Versions' },
  { value: 'history', label: 'History' },
];

const isTab = (value: string | undefined): value is TemplateTab => tabs.some((tab) => tab.value === value);

type Panel =
  | { kind: 'details' }
  | { kind: 'publish' }
  | { kind: 'retire' }
  | { kind: 'addSection' }
  | { kind: 'addSubSection'; parent: ProfileSectionAdminDto }
  | { kind: 'editSection'; section: ProfileSectionAdminDto }
  | { kind: 'addQuestion'; section: ProfileSectionAdminDto };

const allowed = (template: ProfileTemplateDetailDto, action: string) =>
  template.actions.find((item) => item.action === action)?.allowed ?? false;

/** `/profile-templates/:id/:tab?` Template builder (plan section 11): Build, Preview and Versions. */
export function TemplateBuilderPage() {
  const { id = '', tab } = useParams();
  const template = useProfileTemplateQuery(id);

  if (tab !== undefined && !isTab(tab)) return <Navigate to={paths.profileTemplate(id)} replace />;
  if (template.isLoading) return <LoadingPlaceholder label="Loading the template" lines={8} />;
  if (template.error || !template.data) {
    return <ErrorState error={template.error} onRetry={() => void template.refetch()} />;
  }
  return <Builder template={template.data} tab={tab ?? 'build'} />;
}

function Builder({ template, tab }: { template: ProfileTemplateDetailDto; tab: TemplateTab }) {
  const navigate = useNavigate();
  const lookups = useLookupsQuery();
  const messageFor = useErrorMessage();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newVersion, versioned] = useNewProfileTemplateVersionMutation();
  const [publish, published] = usePublishProfileTemplateMutation();
  const [retire, retired] = useRetireProfileTemplateMutation();
  // Claim questions are managed on Our Claim Questions, so this builder only shows them.
  const managedElsewhere = template.purpose === 'ClaimQuestions';
  const can = (action: Parameters<typeof allowed>[1]) => !managedElsewhere && allowed(template, action);
  const editable = can('Edit');
  const problems = useProfileTemplateProblemsQuery(template.id, { skip: !can('Publish') });
  const close = () => setPanel(null);
  /** Another version of this template that is a draft: where changes are made while this one stays live. */
  const draft = editable ? undefined : template.otherVersions.find((item) => item.status === 'Draft');

  const onNewVersion = async () => {
    const response = await newVersion(template.id);
    if ('data' in response && response.data) void navigate(paths.profileTemplate(response.data.id));
  };

  const scope = [
    purposeLabels[template.purpose],
    audienceLabels[template.audience],
    termLabel(template.termCode, lookups.data),
    template.purpose === 'ClaimQuestions' ? collegeLabel(template, lookups.data) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <PageHeader
        title={template.name}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-monospace">{template.code}</span>
            <span>Version {template.version}</span>
            <StatusBadge status={template.status} />
            <span className="text-secondary">{scope}</span>
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Profile Templates', to: paths.profileTemplates },
          { label: `${template.name} v${String(template.version)}` },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {editable && (
              <button type="button" className="btn btn-outline-primary" onClick={() => setPanel({ kind: 'details' })}>
                Edit details
              </button>
            )}
            {draft && (
              <Link to={paths.profileTemplate(draft.id)} className="btn btn-primary">
                <i className="bi bi-pencil me-1" aria-hidden="true" />
                Edit draft (version {draft.version})
              </Link>
            )}
            {can('NewVersion') && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={versioned.isLoading}
                aria-busy={versioned.isLoading}
                onClick={() => void onNewVersion()}
              >
                <i className="bi bi-pencil me-1" aria-hidden="true" />
                Edit template
              </button>
            )}
            {can('Retire') && (
              <button type="button" className="btn btn-outline-danger" onClick={() => setPanel({ kind: 'retire' })}>
                Retire
              </button>
            )}
            {can('Publish') && (
              <button type="button" className="btn btn-primary" onClick={() => setPanel({ kind: 'publish' })}>
                Publish
              </button>
            )}
          </div>
        }
      />
      <FormAlert message={versioned.error ? messageFor(versioned.error) : undefined} />
      {managedElsewhere && (
        <p className="alert alert-info">
          Claim questions are changed on <Link to={paths.claimForms}>Our Claim Questions</Link>, for DHE and for each college. This page only shows
          this version.
        </p>
      )}
      {!managedElsewhere && !editable && template.status !== 'Draft' && (
        <p className="alert alert-info">
          {template.status === 'Published'
            ? 'This version is live, so it cannot change.'
            : 'This version is retired and no longer used.'}
          {draft && ` Changes are made in the draft, version ${String(draft.version)}, and go live when it is published.`}
          {can('NewVersion') &&
            ' Edit template makes a draft copy where you add, change and remove sections and questions. Students keep seeing this version until you publish the draft.'}
        </p>
      )}

      <nav aria-label="Template" className="mb-4">
        <ul className="nav nav-tabs">
          {tabs.map((item) => (
            <li key={item.value} className="nav-item">
              <Link
                to={paths.profileTemplate(template.id, item.value)}
                className={`nav-link ${tab === item.value ? 'active' : ''}`}
                aria-current={tab === item.value ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === 'build' && (
        <BuildTab
          template={template}
          editable={editable}
          selectedId={selectedId}
          onSelect={setSelectedId}
          openPanel={setPanel}
        />
      )}
      {tab === 'preview' && <TemplatePreview template={template} />}
      {tab === 'versions' && <VersionsTab template={template} />}
      {tab === 'history' && <HistoryTab template={template} />}

      {panel?.kind === 'details' && <TemplateOffcanvas template={template} onClose={close} />}
      {(panel?.kind === 'addSection' || panel?.kind === 'addSubSection' || panel?.kind === 'editSection') && (
        <SectionOffcanvas
          template={template}
          section={panel.kind === 'editSection' ? panel.section : null}
          parent={panel.kind === 'addSubSection' ? panel.parent : null}
          onDone={(sectionId) => {
            setSelectedId(sectionId);
            close();
          }}
          onClose={close}
        />
      )}
      {panel?.kind === 'addQuestion' && <QuestionOffcanvas section={panel.section} onClose={close} />}
      {panel?.kind === 'publish' && (
        <ReasonOffcanvas
          title={`Publish ${template.name} v${String(template.version)}`}
          confirmLabel="Publish"
          blocked={problems.isFetching || (problems.data?.length ?? 0) > 0}
          busy={published.isLoading}
          error={published.error ? messageFor(published.error) : undefined}
          onClose={close}
          onConfirm={(reason) =>
            void publish({ id: template.id, body: { reason } }).then((response) => {
              if (!('error' in response)) close();
            })
          }
        >
          {problems.isFetching ? (
            <LoadingPlaceholder label="Checking the template" lines={2} />
          ) : problems.data && problems.data.length > 0 ? (
            <div className="alert alert-danger">
              <p className="fw-semibold mb-2">Fix these before publishing:</p>
              <ul className="mb-0">
                {problems.data.map((problem) => (
                  <li key={`${problem.sectionKey ?? ''}-${problem.questionKey ?? ''}-${problem.message}`}>
                    {problem.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p>
              Students and guardians see this version from now on. The version live for the same purpose, audience, term
              and college is retired. Answers already given are kept.
            </p>
          )}
        </ReasonOffcanvas>
      )}
      {panel?.kind === 'retire' && (
        <ReasonOffcanvas
          title={`Retire ${template.name} v${String(template.version)}`}
          confirmLabel="Retire"
          busy={retired.isLoading}
          error={retired.error ? messageFor(retired.error) : undefined}
          onClose={close}
          onConfirm={(reason) =>
            void retire({ id: template.id, body: { reason } }).then((response) => {
              if (!('error' in response)) close();
            })
          }
        >
          <p>Nobody is asked these questions any more. Answers already given are kept.</p>
        </ReasonOffcanvas>
      )}
    </>
  );
}

function BuildTab({
  template,
  editable,
  selectedId,
  onSelect,
  openPanel,
}: {
  template: ProfileTemplateDetailDto;
  editable: boolean;
  selectedId: string | null;
  onSelect: (sectionId: string) => void;
  openPanel: (panel: Panel) => void;
}) {
  const messageFor = useErrorMessage();
  const [updateTemplate, placed] = useUpdateProfileTemplateMutation();
  const sections = new Map(template.library.sections.map((item) => [item.id, item]));
  const topIds = placedSectionIds(template);
  const selected = (selectedId && sections.get(selectedId)) || (topIds[0] ? sections.get(topIds[0]) : undefined);

  const formSections = topIds.flatMap((sectionId) => {
    const top = sections.get(sectionId);
    if (!top) return [];
    return [top, ...top.subSectionIds.map((subId) => sections.get(subId)).filter((sub) => sub !== undefined)];
  });

  const saveOrder = (next: string[]) => void updateTemplate({ id: template.id, body: templateBody(template, next) });

  const sectionButton = (section: ProfileSectionAdminDto, sub: boolean) => {
    const current = selected?.id === section.id;
    const count = section.questions.filter((placement) => placement.isActive).length;
    return (
      <button
        type="button"
        className={`btn text-start flex-grow-1 mmf-section-pick ${current ? 'btn-light border-primary' : 'btn-link text-body'} ${sub ? 'ps-4' : ''}`}
        aria-pressed={current}
        onClick={() => onSelect(section.id)}
      >
        <span className="d-block fw-semibold">
          {sub && <i className="bi bi-arrow-return-right me-1" aria-hidden="true" />}
          {section.title}
        </span>
        <span className="d-block small text-secondary">
          {count} {count === 1 ? 'question' : 'questions'}
          {section.isRepeatable && ' · repeats'}
          {section.rules?.showWhen && ' · has a rule'}
        </span>
      </button>
    );
  };

  return (
    <div className="row g-4">
      <div className="col-12 col-xl-4">
        <SectionCard
          title="Sections"
          description="In the order people see them."
          footer={
            editable && (
              <button type="button" className="btn btn-primary w-100" onClick={() => openPanel({ kind: 'addSection' })}>
                <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                Add section
              </button>
            )
          }
        >
          <FormAlert message={placed.error ? messageFor(placed.error) : undefined} />
          {topIds.length === 0 ? (
            <p className="text-secondary mb-0">No sections yet.</p>
          ) : (
            <ol className="list-unstyled mb-0 d-grid gap-2">
              {topIds.map((sectionId, index) => {
                const section = sections.get(sectionId);
                if (!section) return null;
                return (
                  <li key={sectionId}>
                    <div className="d-flex align-items-start gap-1">
                      {sectionButton(section, false)}
                      {editable && (
                        <span className="d-flex flex-shrink-0">
                          <button
                            type="button"
                            className="btn btn-link btn-sm mmf-icon-button"
                            aria-label={`Move ${section.title} up`}
                            disabled={index === 0 || placed.isLoading}
                            onClick={() => saveOrder(move(topIds, index, -1))}
                          >
                            <i className="bi bi-arrow-up" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-link btn-sm mmf-icon-button"
                            aria-label={`Move ${section.title} down`}
                            disabled={index === topIds.length - 1 || placed.isLoading}
                            onClick={() => saveOrder(move(topIds, index, 1))}
                          >
                            <i className="bi bi-arrow-down" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-link btn-sm text-danger mmf-icon-button"
                            aria-label={`Remove ${section.title} from this template`}
                            disabled={placed.isLoading}
                            onClick={() => saveOrder(topIds.filter((other) => other !== sectionId))}
                          >
                            <i className="bi bi-x-lg" aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </div>
                    {section.subSectionIds.length > 0 && (
                      <ul className="list-unstyled mt-1 mb-0 d-grid gap-1">
                        {section.subSectionIds.map((subId) => {
                          const sub = sections.get(subId);
                          return sub && <li key={subId}>{sectionButton(sub, true)}</li>;
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </SectionCard>
      </div>
      <div className="col-12 col-xl-8">
        {selected ? (
          <SectionPanel
            key={selected.id}
            section={selected}
            questions={template.library.questions}
            formSections={formSections}
            templateId={template.id}
            claimQuestions={template.purpose === 'ClaimQuestions'}
            editable={editable}
            onEdit={() => openPanel({ kind: 'editSection', section: selected })}
            onAddSubSection={
              selected.parentSectionId === null ? () => openPanel({ kind: 'addSubSection', parent: selected }) : null
            }
            onAddQuestion={() => openPanel({ kind: 'addQuestion', section: selected })}
          />
        ) : (
          <SectionCard title="Questions">
            <p className="text-secondary mb-0">
              {editable ? 'Add a section, then add questions to it.' : 'This template has no sections.'}
            </p>
          </SectionCard>
        )}
      </div>
    </div>
  );
}

function VersionsTab({ template }: { template: ProfileTemplateDetailDto }) {
  const versions = [
    { id: template.id, version: template.version, status: template.status },
    ...template.otherVersions,
  ].sort((a, b) => b.version - a.version);
  return (
    <SectionCard title="Versions" description="Answers belong to the questions, so they carry across versions.">
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <caption className="visually-hidden">Versions of {template.code}</caption>
          <thead>
            <tr>
              <th scope="col">Version</th>
              <th scope="col">Status</th>
              <th scope="col">Published</th>
            </tr>
          </thead>
          <tbody>
            {versions.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.id === template.id ? (
                    <span className="fw-semibold">Version {item.version} (this one)</span>
                  ) : (
                    <Link to={paths.profileTemplate(item.id)}>Version {item.version}</Link>
                  )}
                </td>
                <td>
                  <StatusBadge status={item.status} />
                </td>
                <td className="small">
                  {item.id === template.id ? <DateText value={template.publishedAt} empty="Not yet" /> : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
