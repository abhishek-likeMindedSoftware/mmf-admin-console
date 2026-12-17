import { PageHeader } from '@mmf/shared';
import { CLAIMS_GRID_RESOURCE } from '@/api/claimsApi';
import { paths } from '@/app/paths';
import { DataGrid } from '@/components/grid';
import { claimColumns, claimHref, claimKey, claimViews } from './claimColumns';

/**
 * `/claims` Claims: every claim a student has submitted. DHE sees all colleges; a college user sees only its own (the
 * API scopes the rows from the sign-in, never from the page).
 */
export function ClaimsPage() {
  return (
    <>
      <PageHeader
        title="Claims"
        subtitle="Students who claimed their spot, and whether the college has confirmed it."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Claims' }]}
      />
      <DataGrid
        resource={CLAIMS_GRID_RESOURCE}
        label="Claims"
        columns={claimColumns}
        rowKey={claimKey}
        rowHref={claimHref}
        views={claimViews}
        searchPlaceholder="Claim number, student, SASID or college"
        emptyTitle="No claims yet"
      />
    </>
  );
}
