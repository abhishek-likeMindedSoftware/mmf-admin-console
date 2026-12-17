import {
  type ConsoleOfferDetailDto,
  DateText,
  ErrorState,
  LoadingPlaceholder,
  MoneyText,
  PageHeader,
  SectionCard,
  StatusBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useConsoleOfferQuery, useDeleteOfferMutation, useWithdrawOfferMutation } from '@/api/offersApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { findAction } from '@/features/work-queue/workQueue';

const WITHDRAW = 'Withdraw';
const DELETE = 'Delete';

/** `/offers/:id` One offer (DHE_CONSOLE_PLAN.md section 11, C6): the figures the student sees, its file and its claim. */
export function OfferPage() {
  const { id = '' } = useParams();
  const offer = useConsoleOfferQuery(id);

  if (offer.isLoading) return <LoadingPlaceholder label="Loading the offer" lines={8} />;
  if (offer.error || !offer.data) return <ErrorState error={offer.error} onRetry={() => void offer.refetch()} />;
  return <Offer offer={offer.data} />;
}

function Offer({ offer }: { offer: ConsoleOfferDetailDto }) {
  const messageFor = useErrorMessage();
  const can = useCan();
  const navigate = useNavigate();
  const [withdrawing, setWithdrawing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [withdraw, withdrawn] = useWithdrawOfferMutation();
  const [remove, removed] = useDeleteOfferMutation();
  const withdrawState = findAction(offer.actions, WITHDRAW);
  const deleteState = findAction(offer.actions, DELETE);
  const costs = offer.costs;

  const costRows: [string, number | null][] = [
    ['Tuition', costs.tuition],
    ['Mandatory fees', costs.mandatoryFees],
    ['Housing', costs.housing],
    ['Meals', costs.meals],
    ['Books and supplies', costs.booksAndSupplies],
    ['Transportation', costs.transportation],
    ['Personal', costs.personal],
  ];

  return (
    <>
      <PageHeader
        title={`${offer.institution.shortName}: ${offer.programName ?? 'Undeclared'}`}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <StatusBadge status={offer.status} />
            <StatusBadge status={offer.offerType} />
            <span>{offer.term.name}</span>
            <span className="text-secondary">
              Issued <DateText value={offer.issuedAt} format="date" />
            </span>
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Offers', to: paths.offers },
          { label: `${offer.student.displayName}, ${offer.institution.shortName}` },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {withdrawState && (
              <button
                type="button"
                className="btn btn-outline-danger"
                disabled={!withdrawState.allowed}
                title={withdrawState.allowed ? undefined : (withdrawState.reason ?? undefined)}
                onClick={() => setWithdrawing(true)}
              >
                Withdraw offer
              </button>
            )}
            {deleteState && can('offers.manage') && (
              <button
                type="button"
                className="btn btn-outline-danger"
                disabled={!deleteState.allowed}
                title={deleteState.allowed ? undefined : (deleteState.reason ?? undefined)}
                onClick={() => setDeleting(true)}
              >
                Delete offer
              </button>
            )}
          </div>
        }
      />

      <div className="row g-4">
        <div className="col-12 col-xl-8 d-flex flex-column gap-4">
          <SectionCard
            title="Cost of attendance"
            description={
              costs.isSampleFigure ? 'Sample figures for one year, as the student sees them.' : 'Estimates for one year.'
            }
          >
            <div className="table-responsive">
              <table className="table table-sm mb-0">
                <caption className="visually-hidden">Cost of attendance</caption>
                <tbody>
                  {costRows.map(([label, amount]) => (
                    <tr key={label}>
                      <th scope="row" className="fw-normal">
                        {label}
                      </th>
                      <td className="text-end">
                        {amount === null ? (
                          <span className="text-secondary">Not included</span>
                        ) : (
                          <MoneyText amount={amount} label="sample figure" />
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">Total cost</th>
                    <td className="text-end fw-semibold">
                      <MoneyText amount={costs.totalCost} label="sample figure" />
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Grants</th>
                    <td className="text-end">
                      <MoneyText amount={costs.totalGrants} label="sample figure" />
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Estimated net cost</th>
                    <td className="text-end fw-semibold">
                      <MoneyText amount={costs.estimatedNetCost} label="sample figure" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Aid in the offer" description="As listed in the offer file.">
            {offer.aid.length === 0 ? (
              <p className="text-secondary mb-0">The offer lists no aid.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm mb-0">
                  <caption className="visually-hidden">Aid in the offer</caption>
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Kind</th>
                      <th scope="col" className="text-end">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {offer.aid.map((item) => (
                      <tr key={`${item.aidType}-${item.name}`}>
                        <td>{item.name}</td>
                        <td>{item.isGrant ? 'Grant' : 'Other aid'}</td>
                        <td className="text-end">
                          <MoneyText amount={item.amount} label={item.isEstimate ? 'estimate' : 'sample figure'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {offer.additionalStepNote && (
            <SectionCard title="Additional step">
              <p className="mb-0">{offer.additionalStepNote}</p>
            </SectionCard>
          )}
        </div>

        <div className="col-12 col-xl-4 d-flex flex-column gap-4">
          <SectionCard title="Student">
            <p className="h6 mb-1">{offer.student.displayName}</p>
            <p className="small text-secondary">SASID ending {offer.student.sasidLast4}</p>
            <Link className="btn btn-outline-primary btn-sm" to={paths.student(offer.student.studentId, 'offers')}>
              Open the student
            </Link>
          </SectionCard>
          <SectionCard title="Where it came from">
            <dl className="row small mb-0">
              <dt className="col-6">Offer file</dt>
              <dd className="col-6">
                <Link to={paths.offerFile(offer.offerFileId)}>Version {offer.fileVersion}</Link>
              </dd>
              <dt className="col-6">Claim</dt>
              <dd className="col-6">
                {offer.claimNumber ? (
                  <Link className="font-monospace" to={paths.claim(offer.claimNumber)}>
                    {offer.claimNumber}
                  </Link>
                ) : (
                  <span className="text-secondary">None</span>
                )}
              </dd>
            </dl>
          </SectionCard>
        </div>
      </div>

      {withdrawing && (
        <ReasonOffcanvas
          title="Withdraw this offer"
          confirmLabel="Withdraw offer"
          busy={withdrawn.isLoading}
          error={withdrawn.error ? messageFor(withdrawn.error) : undefined}
          onClose={() => setWithdrawing(false)}
          onConfirm={(reason) => {
            void withdraw({ id: offer.id, body: { reason } }).then((response) => {
              if (!('error' in response)) setWithdrawing(false);
            });
          }}
        >
          <p>
            The student can no longer claim this offer and gets an in-app message. Staff cannot undo a withdrawal from the
            console.
          </p>
        </ReasonOffcanvas>
      )}
      {deleting && (
        <ReasonOffcanvas
          title="Delete this offer"
          confirmLabel="Delete offer"
          busy={removed.isLoading}
          error={removed.error ? messageFor(removed.error) : undefined}
          onClose={() => setDeleting(false)}
          onConfirm={(reason) => {
            void remove({ id: offer.id, body: { reason } }).then((response) => {
              if (!('error' in response)) void navigate(paths.offers);
            });
          }}
        >
          <p>
            The offer, its costs and its aid are removed from the console and the portal. The audit log keeps them. An
            offer with a claim cannot be deleted.
          </p>
        </ReasonOffcanvas>
      )}
    </>
  );
}
