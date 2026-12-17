import { type ConsoleOfferRowDto, PageHeader } from '@mmf/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { OFFERS_GRID_RESOURCE } from '@/api/offersApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { DataGrid, type GridColumn, type GridView } from '@/components/grid';
import { offerColumns, offerHref, offerKey } from '@/features/offer-files/offerColumns';
import { AddOfferOffcanvas } from './AddOfferOffcanvas';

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

/** `/offers` Offers (DHE_CONSOLE_PLAN.md section 11, C6): every offer from every published offer file. */
export function OffersPage() {
  const can = useCan();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Offers"
        subtitle="Every offer the colleges made through published offer files. Costs are sample figures."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Offers' }]}
        actions={
          can('offers.manage') && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add Offer
            </button>
          )
        }
      />
      <DataGrid
        resource={OFFERS_GRID_RESOURCE}
        label="Offers"
        columns={columns}
        rowKey={offerKey}
        rowHref={offerHref}
        views={views}
        searchPlaceholder="Student, SASID, college or program"
        emptyTitle="No offers yet"
      />
      {adding && (
        <AddOfferOffcanvas
          onCreated={(offerId) => {
            setAdding(false);
            void navigate(paths.offer(offerId));
          }}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
}
