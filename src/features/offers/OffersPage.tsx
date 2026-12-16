import { type ConsoleOfferRowDto, PageHeader } from '@mmf/shared';
import { OFFERS_GRID_RESOURCE } from '@/api/offersApi';
import { paths } from '@/app/paths';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { offerColumns, offerKey } from '@/features/offer-files/offerColumns';

const columns: GridColumn<ConsoleOfferRowDto>[] = [
  ...offerColumns.slice(0, 3),
  {
    field: 'term.code',
    header: 'Term',
    value: (offer) => offer.term.code,
    render: (offer) => offer.term.name,
    filter: 'values',
    groupable: true,
  },
  ...offerColumns.slice(3),
  {
    field: 'fileVersion',
    header: 'File version',
    value: (offer) => offer.fileVersion,
    filter: 'number',
    align: 'end',
  },
];

const views: GridView[] = [
  { key: 'available', label: 'Available', state: { filters: [{ field: 'status', op: 'in', values: ['Available'] }] } },
  { key: 'claimed', label: 'Claimed', state: { filters: [{ field: 'status', op: 'in', values: ['Claimed'] }] } },
  {
    key: 'additional-step',
    label: 'Additional step required',
    state: { filters: [{ field: 'offerType', op: 'in', values: ['AdditionalStepRequired'] }] },
  },
  { key: 'superseded', label: 'Superseded', state: { filters: [{ field: 'status', op: 'in', values: ['Superseded'] }] } },
  { key: 'all', label: 'All offers', state: {} },
];

const rowHref = (offer: ConsoleOfferRowDto) => paths.offer(offer.id);

/** `/offers` Offers (DHE_CONSOLE_PLAN.md section 11, C6): every offer from every published offer file. */
export function OffersPage() {
  return (
    <>
      <PageHeader
        title="Offers"
        subtitle="Every offer the colleges made through published offer files. Costs are sample figures."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Offers' }]}
      />
      <DataGrid
        resource={OFFERS_GRID_RESOURCE}
        label="Offers"
        columns={columns}
        rowKey={offerKey}
        rowHref={rowHref}
        views={views}
        searchPlaceholder="Student, SASID, college or program"
        emptyTitle="No offers yet"
      />
    </>
  );
}
