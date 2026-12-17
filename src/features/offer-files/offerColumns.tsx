import { type ConsoleOfferRowDto, DateText, MoneyText, StatusBadge } from '@mmf/shared';
import { paths } from '@/app/paths';
import type { GridColumn } from '@/components/grid';

/** The offer grid columns (offer file Offers tab and Student 360 Offers tab); fields match the API's Offers grid. */
export const offerColumns: GridColumn<ConsoleOfferRowDto>[] = [
  {
    field: 'student.lastName',
    header: 'Student',
    value: (offer) => offer.student.displayName,
    render: (offer) => (
      <>
        {offer.student.lastName}, {offer.student.firstName}
        <span className="d-block small text-secondary">SASID ending {offer.student.sasidLast4}</span>
      </>
    ),
    filter: 'text',
    exportFields: ['student.lastName', 'student.firstName', 'student.sasidLast4'],
    width: 220,
  },
  {
    field: 'institution.code',
    header: 'College',
    value: (offer) => offer.institution.code,
    render: (offer) => offer.institution.shortName,
    filter: 'values',
    groupable: true,
  },
  { field: 'programName', header: 'Program', value: (offer) => offer.programName, filter: 'text' },
  {
    field: 'offerType',
    header: 'Offer type',
    value: (offer) => offer.offerType,
    render: (offer) => <StatusBadge status={offer.offerType} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'status',
    header: 'Status',
    value: (offer) => offer.status,
    render: (offer) => <StatusBadge status={offer.status} />,
    filter: 'values',
    groupable: true,
  },
  {
    field: 'estimatedNetCost',
    header: 'Net cost',
    value: (offer) => offer.estimatedNetCost,
    render: (offer) => <MoneyText amount={offer.estimatedNetCost} label="sample figure" />,
    filter: 'number',
    align: 'end',
  },
  {
    field: 'issuedAt',
    header: 'Issued',
    value: (offer) => offer.issuedAt,
    render: (offer) => <DateText value={offer.issuedAt} format="date" />,
    filter: 'date',
  },
];

export const offerKey = (offer: ConsoleOfferRowDto) => offer.id;

/** The offer's own page. */
export const offerHref = (offer: ConsoleOfferRowDto) => paths.offer(offer.id);
