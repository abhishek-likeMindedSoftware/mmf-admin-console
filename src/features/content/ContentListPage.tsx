import {
  type ContentDetailDto,
  type ContentRowDto,
  type ContentType,
  DateText,
  PageHeader,
  StatusBadge,
} from '@mmf/shared';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { contentResource } from '@/api/contentApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { type ContentTypeConfig, contentTypeList, contentTypes, isContentType } from './contentTypes';
import { NewAcknowledgmentOffcanvas } from './NewAcknowledgmentOffcanvas';
import { NewEmailTemplateOffcanvas } from './NewEmailTemplateOffcanvas';
import { useLanguageLabel } from './useLanguages';

/** The types DHE can add an item to (ContentKinds.cs, Creatable). */
const CREATABLE = new Set<ContentType>(['acknowledgments', 'email-templates']);

const views: GridView[] = [
  { key: 'published', label: 'Published', state: { filters: [{ field: 'status', op: 'in', values: ['Published'] }] } },
  { key: 'drafts', label: 'Drafts', state: { filters: [{ field: 'status', op: 'in', values: ['Draft'] }] } },
  { key: 'all', label: 'All versions', state: {} },
];

const rowKey = (row: ContentRowDto) => row.id;

/** `/content/:type` Content (plan section 11): one grid per type, with the four types as tabs. */
export function ContentListPage() {
  const { type } = useParams();
  if (!isContentType(type)) return <Navigate to={paths.contentRules} replace />;
  // The key gives each type its own grid state.
  return <ContentList key={type} config={contentTypes[type]} />;
}

function ContentList({ config }: { config: ContentTypeConfig }) {
  const navigate = useNavigate();
  const canEdit = useCan()('content.edit');
  const [adding, setAdding] = useState(false);
  const languageLabel = useLanguageLabel();
  const columns = useMemo(() => contentColumns(config, languageLabel), [config, languageLabel]);
  const rowHref = useMemo(() => (row: ContentRowDto) => paths.contentItem(config.type, row.id), [config.type]);
  /** Acknowledgments and email templates can be added (email templates only for a system code). */
  const canCreate = canEdit && CREATABLE.has(config.type);
  const openDraft = (draft: ContentDetailDto) => {
    setAdding(false);
    void navigate(paths.contentItem(config.type, draft.id));
  };

  return (
    <>
      <PageHeader
        title={config.title}
        subtitle={config.description}
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: config.title },
        ]}
        actions={
          canCreate ? (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              New {config.singular}
            </button>
          ) : undefined
        }
      />
      <ContentTabs current={config.type} />
      <DataGrid
        resource={contentResource(config.type)}
        label={config.title}
        columns={columns}
        rowKey={rowKey}
        rowHref={rowHref}
        views={views}
        searchPlaceholder={`${config.keyLabel} or ${config.titleLabel.toLowerCase()}`}
        emptyTitle={`No ${config.title.toLowerCase()} match`}
      />
      {adding && config.type === 'acknowledgments' && (
        <NewAcknowledgmentOffcanvas onClose={() => setAdding(false)} onDone={openDraft} />
      )}
      {adding && config.type === 'email-templates' && (
        <NewEmailTemplateOffcanvas onClose={() => setAdding(false)} onDone={openDraft} />
      )}
    </>
  );
}

function ContentTabs({ current }: { current: ContentType }) {
  return (
    <nav aria-label="Content types" className="mb-4">
      <ul className="nav nav-tabs">
        {contentTypeList.map((item) => (
          <li key={item.type} className="nav-item">
            <Link
              to={paths.content(item.type)}
              className={`nav-link ${current === item.type ? 'active' : ''}`}
              aria-current={current === item.type ? 'page' : undefined}
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function contentColumns(
  config: ContentTypeConfig,
  languageLabel: (code: string) => string,
): GridColumn<ContentRowDto>[] {
  return [
    {
      field: 'key',
      header: config.keyLabel,
      value: (row) => row.key,
      render: (row) => (
        <>
          <span className="font-monospace">{row.key}</span>
          <span className="visually-hidden">
            {' '}
            {languageLabel(row.language)} version {row.version}
          </span>
        </>
      ),
      filter: 'text',
      width: 200,
    },
    {
      field: 'language',
      header: 'Language',
      value: (row) => row.language,
      render: (row) => languageLabel(row.language),
      valueLabel: languageLabel,
      filter: 'values',
      groupable: true,
    },
    {
      field: 'version',
      header: 'Version',
      value: (row) => row.version,
      render: (row) => `v${String(row.version)}`,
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
    {
      field: 'title',
      header: config.titleLabel,
      value: (row) => row.title,
      render: (row) => (
        <span className="d-inline-block text-truncate" style={{ maxWidth: '28rem' }}>
          {row.title}
        </span>
      ),
      filter: 'text',
    },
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
      exportFields: ['publishedAt', 'publishedBy'],
      filter: 'date',
    },
  ];
}
