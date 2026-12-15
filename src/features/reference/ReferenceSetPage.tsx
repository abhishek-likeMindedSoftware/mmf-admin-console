import { PageHeader } from '@mmf/shared';
import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { referenceResource } from '@/api/referenceApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn } from '@/components/grid';
import { ReferenceOffcanvas } from './ReferenceOffcanvas';
import { type ReferenceSetConfig, isReferenceSet, referenceConfigs } from './referenceSets';

type Row = { id: string };

/** `/reference/:set` One Reference Data set (DHE_CONSOLE_PLAN.md section 11, C8): the grid, and add and edit for administrators. */
export function ReferenceSetPage() {
  const { set } = useParams();
  if (!isReferenceSet(set)) return <Navigate to={paths.referenceData} replace />;
  // The key gives each set its own grid and form state.
  return <ReferenceSet key={set} config={referenceConfigs[set] as unknown as ReferenceSetConfig<Row>} />;
}

function ReferenceSet({ config }: { config: ReferenceSetConfig<Row> }) {
  const can = useCan();
  const canEdit = can('reference.edit');
  // undefined: closed; null: adding; a row: editing it.
  const [editing, setEditing] = useState<Row | null | undefined>(undefined);

  const columns = useMemo<GridColumn<Row>[]>(
    () =>
      canEdit
        ? [
            ...config.columns,
            {
              field: 'actions',
              header: 'Actions',
              sortable: false,
              exportFields: [],
              align: 'end',
              render: (row) => (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  aria-label={`Edit ${config.name(row)}`}
                  onClick={() => setEditing(row)}
                >
                  Edit
                </button>
              ),
            },
          ]
        : config.columns,
    [canEdit, config],
  );

  return (
    <>
      <PageHeader
        title={config.title}
        subtitle={config.description}
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Reference Data', to: paths.referenceData },
          { label: config.title },
        ]}
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add {config.singular}
            </button>
          )
        }
      />
      <DataGrid
        resource={referenceResource(config.set)}
        label={config.title}
        columns={columns}
        rowKey={rowKey}
        searchPlaceholder={config.searchPlaceholder}
        emptyTitle={`No ${config.title.toLowerCase()} match`}
      />
      {editing !== undefined && <ReferenceOffcanvas config={config} item={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

const rowKey = (row: Row) => row.id;
