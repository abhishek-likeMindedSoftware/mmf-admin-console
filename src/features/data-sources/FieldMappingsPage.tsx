import { EmptyState, ErrorState, LoadingPlaceholder, PageHeader, SelectField } from '@mmf/shared';
import { skipToken } from '@reduxjs/toolkit/query';
import { Link, useSearchParams } from 'react-router';
import { useDataSourceQuery, useDataSourcesQuery } from '@/api/dataSourcesApi';
import { paths } from '@/app/paths';
import { MappingsEditor } from './MappingsEditor';

const TITLE = 'Field Mappings';
const SOURCE_PARAM = 'source';

/**
 * `/field-mappings` (DHE_CONSOLE_PLAN.md section 11, "Data", C7): the mappings of one data source at a time, chosen in the
 * picker and remembered in the URL (`?source=`). Program Administrators edit; Operations Analysts read.
 */
export function FieldMappingsPage() {
  const [params, setParams] = useSearchParams();
  const sources = useDataSourcesQuery();
  const list = sources.data ?? [];
  const asked = params.get(SOURCE_PARAM);
  // An unknown or missing source falls back to the first in the list.
  const chosen = list.find((source) => source.id === asked) ?? list[0];
  const source = useDataSourceQuery(chosen?.id ?? skipToken);
  // currentData, not data: after a switch the previous source's mappings must not show while the new ones load.
  const detail = source.currentData;

  return (
    <>
      <PageHeader
        title={TITLE}
        subtitle="How the columns of each incoming file become fields in MyMassFuture."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: TITLE }]}
      />
      {sources.isLoading ? (
        <LoadingPlaceholder label="Loading the data sources" lines={2} />
      ) : !sources.data ? (
        <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
      ) : !chosen ? (
        <EmptyState icon="bi-database" title="No data sources" description="There are no data sources to map yet." />
      ) : (
        <>
          <div className="row g-3 align-items-end mb-2">
            <div className="col-md-6 col-lg-4">
              <SelectField
                label="Data source"
                options={list.map((item) => ({ value: item.id, label: item.name }))}
                value={chosen.id}
                onChange={(event) => setParams({ [SOURCE_PARAM]: event.target.value }, { replace: true })}
              />
            </div>
            <div className="col-md-6 col-lg-8 mb-3">
              <Link to={paths.dataSource(chosen.id)}>See the runs of {chosen.name}</Link>
            </div>
          </div>
          {!detail && source.isFetching ? (
            <LoadingPlaceholder label="Loading the field mappings" lines={6} />
          ) : source.error || !detail ? (
            <ErrorState error={source.error} onRetry={() => void source.refetch()} />
          ) : (
            // A new key per source, so an unsaved edit of one source never carries over to another.
            <div className="row g-4">
              <div className="col-12">
                <MappingsEditor key={detail.id} source={detail} />
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
