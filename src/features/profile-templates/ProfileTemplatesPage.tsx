import {
  type ConsoleLookupsDto,
  DateText,
  PageHeader,
  type ProfileAudience,
  type ProfileTemplatePurpose,
  type ProfileTemplateRowDto,
  StatusBadge,
} from '@mmf/shared';
import { useMemo, useState } from 'react';
import { useLookupsQuery } from '@/api/adminApi';
import { TEMPLATE_GRID_RESOURCE } from '@/api/profileTemplatesApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { audienceLabels, collegeLabel, purposeLabels, termLabel } from './labels';
import { TemplateOffcanvas } from './TemplateOffcanvas';

const views: GridView[] = [
  { key: 'all', label: 'All versions', state: {} },
  { key: 'published', label: 'Published', state: { filters: [{ field: 'status', op: 'in', values: ['Published'] }] } },
  { key: 'drafts', label: 'Drafts', state: { filters: [{ field: 'status', op: 'in', values: ['Draft'] }] } },
];

const rowKey = (row: ProfileTemplateRowDto) => row.id;
const rowHref = (row: ProfileTemplateRowDto) => paths.profileTemplate(row.id);

function templateColumns(lookups: ConsoleLookupsDto | undefined): GridColumn<ProfileTemplateRowDto>[] {
  const count = (field: 'sectionCount' | 'questionCount' | 'submissionCount', header: string) => ({
    field,
    header,
    value: (row: ProfileTemplateRowDto) => row[field],
    filter: 'number' as const,
    align: 'end' as const,
  });
  return [
    {
      field: 'name',
      header: 'Template',
      value: (row) => row.name,
      render: (row) => (
        <>
          {row.name}
          <span className="visually-hidden"> version {row.version}</span>
          <span className="d-block small text-secondary font-monospace fw-normal">{row.code}</span>
        </>
      ),
      filter: 'text',
      exportFields: ['name', 'code'],
      width: 220,
    },
    {
      field: 'purpose',
      header: 'Purpose',
      value: (row) => row.purpose,
      render: (row) => purposeLabels[row.purpose],
      valueLabel: (value) => purposeLabels[value as ProfileTemplatePurpose],
      filter: 'values',
      groupable: true,
    },
    {
      field: 'audience',
      header: 'For',
      value: (row) => row.audience,
      render: (row) => audienceLabels[row.audience],
      valueLabel: (value) => audienceLabels[value as ProfileAudience],
      filter: 'values',
      groupable: true,
    },
    {
      field: 'termCode',
      header: 'Term',
      value: (row) => row.termCode,
      render: (row) => termLabel(row.termCode, lookups),
      valueLabel: (value) => termLabel(value || null, lookups),
      filter: 'values',
      groupable: true,
    },
    {
      field: 'institutionCode',
      header: 'College',
      value: (row) => row.institutionCode,
      render: (row) => collegeLabel(row, lookups),
      valueLabel: (value) => collegeLabel({ purpose: 'ClaimQuestions', institutionCode: value || null }, lookups),
      filter: 'values',
      groupable: true,
    },
    {
      field: 'version',
      header: 'Version',
      value: (row) => row.version,
      render: (row) => `v${row.version}`,
      filter: 'number',
    },
    {
      field: 'status',
      header: 'Status',
      value: (row) => row.status,
      render: (row) => <StatusBadge status={row.status} />,
      filter: 'values',
      groupable: true,
    },
    count('sectionCount', 'Sections'),
    count('questionCount', 'Questions'),
    count('submissionCount', 'Answered by'),
    {
      field: 'publishedAt',
      header: 'Published',
      value: (row) => row.publishedAt,
      render: (row) =>
        row.publishedAt ? (
          <span className="small">
            <DateText value={row.publishedAt} />
            <span className="d-block text-secondary">{row.publishedBy}</span>
          </span>
        ) : (
          <span className="text-secondary small">Not yet</span>
        ),
      filter: 'date',
    },
  ];
}

/**
 * `/profile-templates` Profile templates (plan section 11): the forms students and guardians fill in. Program and
 * Super Administrators add and publish them; other staff read them; institution users see their college's claim
 * questions only.
 */
export function ProfileTemplatesPage() {
  const lookups = useLookupsQuery();
  const canEdit = useCan()('profileTemplates.edit');
  const [adding, setAdding] = useState(false);
  const columns = useMemo(() => templateColumns(lookups.data), [lookups.data]);

  return (
    <>
      <PageHeader
        title="Profile Templates"
        subtitle="The questions students and guardians answer in the portal, built from sections and the question bank. Claim questions are managed on Our Claim Questions."
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: 'Profile Templates' },
        ]}
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              New template
            </button>
          )
        }
      />
      <DataGrid
        resource={TEMPLATE_GRID_RESOURCE}
        label="Profile templates"
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        searchPlaceholder="Template name or code"
        emptyTitle="No templates match"
      />
      {adding && <TemplateOffcanvas template={null} onClose={() => setAdding(false)} />}
    </>
  );
}
