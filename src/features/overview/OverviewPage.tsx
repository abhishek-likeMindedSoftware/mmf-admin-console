import {
  EmptyState,
  ErrorState,
  formatDate,
  formatNumber,
  LoadingPlaceholder,
  type OverviewActionDto,
  type OverviewDto,
  PageHeader,
  SectionCard,
  StatCard,
} from '@mmf/shared';
import { useId } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLookupsQuery } from '@/api/adminApi';
import { OVERVIEW_MAX_AGE_SECONDS, useOverviewQuery } from '@/api/overviewApi';
import { paths } from '@/app/paths';
import type { Access } from '@/auth/permissions';
import { useCan } from '@/auth/useCan';
import { FUNNEL_LABELS, percentOf, SEGMENT_LABELS, tileLinks } from './overview';

const TERM_PARAM = 'term';

/** Shortcuts on the home page, each shown only to roles that can open it (DHE_CONSOLE_PLAN.md section 7.3). */
const QUICK_LINKS: { label: string; to: string; icon: string; access: Access }[] = [
  { label: 'Work Queue', to: paths.workQueue, icon: 'bi-inboxes', access: 'workQueue.view' },
  { label: 'Students & Profiles', to: paths.students, icon: 'bi-people', access: 'students.view' },
  { label: 'Offer Files', to: paths.offerFiles, icon: 'bi-file-earmark-spreadsheet', access: 'offerFiles.manage' },
  { label: 'Claims', to: paths.claims, icon: 'bi-check2-square', access: 'deliveries.view' },
  { label: 'Deliveries', to: paths.deliveries, icon: 'bi-send', access: 'deliveries.view' },
  { label: 'Document Requests', to: paths.documentRequests, icon: 'bi-folder2-open', access: 'documentRequests.manage' },
  { label: 'Reports', to: paths.reports, icon: 'bi-bar-chart', access: 'reports.view' },
];

/**
 * `/` Overview (DHE_CONSOLE_PLAN.md section 11, C10): program figures for DHE staff, the college's own for an institution user.
 * The API decides what each role gets; a section it leaves out (null) is not shown.
 */
export function OverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const term = searchParams.get(TERM_PARAM) ?? undefined;
  const overview = useOverviewQuery(term, { refetchOnMountOrArgChange: OVERVIEW_MAX_AGE_SECONDS });
  const lookups = useLookupsQuery();
  const terms = lookups.data?.terms ?? [];
  const data = overview.data;

  const chooseTerm = (code: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (code) next.set(TERM_PARAM, code);
        else next.delete(TERM_PARAM);
        return next;
      },
      { replace: true },
    );

  return (
    <>
      <PageHeader
        title={data?.institution ? `${data.institution.shortName} Overview` : 'Overview'}
        subtitle={data ? `Figures for ${data.term.name}. Times are Eastern Time.` : undefined}
        actions={
          terms.length > 1 ? <TermSelect terms={terms} value={term ?? data?.term.code ?? ''} onChange={chooseTerm} /> : undefined
        }
      />
      {overview.isLoading ? (
        <LoadingPlaceholder label="Loading the overview" lines={8} />
      ) : overview.error || !data ? (
        <ErrorState error={overview.error} title="We could not load the overview" onRetry={() => void overview.refetch()} />
      ) : (
        <OverviewBody data={data} />
      )}
    </>
  );
}

function TermSelect({ terms, value, onChange }: { terms: { code: string; name: string }[]; value: string; onChange: (code: string) => void }) {
  const id = useId();
  return (
    <div className="d-flex align-items-center gap-2">
      <label htmlFor={id} className="form-label mb-0 text-nowrap">
        Term
      </label>
      <select id={id} className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {terms.map((item) => (
          <option key={item.code} value={item.code}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}

function OverviewBody({ data }: { data: OverviewDto }) {
  const can = useCan();
  const { tiles } = data;
  const linkIf = (access: Access, to: () => string) => (can(access) ? to() : undefined);
  const quickLinks = QUICK_LINKS.filter((item) => can(item.access));

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-4">
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            label="Students with offers"
            value={tiles.studentsWithOffers}
            to={linkIf('students.view', tileLinks.studentsWithOffers)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard
            label="Linked"
            value={tiles.linked}
            supporting={`${String(tiles.linkedPercent)}% of students with offers`}
            to={linkIf('students.view', tileLinks.linked)}
          />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard label="Claims submitted" value={tiles.claimsSubmitted} to={linkIf('deliveries.view', tileLinks.claimsSubmitted)} />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard label="Delivered" value={tiles.delivered} to={linkIf('deliveries.view', tileLinks.delivered)} />
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <StatCard label="Acknowledged" value={tiles.acknowledged} to={linkIf('deliveries.view', tileLinks.acknowledged)} />
        </div>
        {tiles.openWorkItems !== null && (
          <div className="col-6 col-md-4 col-xl-2">
            <StatCard label="Open work items" value={tiles.openWorkItems} to={linkIf('workQueue.view', tileLinks.openWorkItems)} />
          </div>
        )}
      </div>

      <div className="row g-4">
        {data.actionsWaiting && (
          <div className="col-12 col-lg-5">
            <SectionCard title="Actions waiting on you" accent className="h-100">
              <ActionsWaiting actions={data.actionsWaiting} />
            </SectionCard>
          </div>
        )}
        <div className={data.actionsWaiting ? 'col-12 col-lg-7' : 'col-12'}>
          <SectionCard
            title="Linking funnel"
            description="Students at each step, out of the students with offers this term."
            className="h-100"
          >
            <BarList
              label="Linking funnel"
              rows={data.funnel.map((stage) => ({ key: stage.stage, label: FUNNEL_LABELS[stage.stage], count: stage.count }))}
              whole={data.funnel[0]?.count ?? 0}
              showPercent
            />
          </SectionCard>
        </div>
        <div className="col-12 col-xl-8">
          <SectionCard title="Claims per day" description="Claims submitted in the last 30 days, by Eastern Time date." className="h-100">
            <ClaimsPerDay days={data.claimsPerDay} />
          </SectionCard>
        </div>
        <div className="col-12 col-xl-4">
          <SectionCard title="Claims by segment" description="Claims submitted this term, by type of college." className="h-100">
            <BarList
              label="Claims by segment"
              rows={data.claimsBySegment.map((row) => ({ key: row.segment, label: SEGMENT_LABELS[row.segment], count: row.count }))}
              whole={Math.max(0, ...data.claimsBySegment.map((row) => row.count))}
            />
          </SectionCard>
        </div>
        {quickLinks.length > 0 && (
          <div className="col-12">
            <SectionCard title="Quick links">
              <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0">
                {quickLinks.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="btn btn-outline-primary">
                      <i className={`bi ${item.icon} me-2`} aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionsWaiting({ actions }: { actions: OverviewActionDto[] }) {
  if (actions.length === 0) return <EmptyState title="Nothing is waiting on you" icon="bi-check2-circle" />;
  return (
    <ul className="list-group list-group-flush">
      {actions.map((action) => (
        <li key={action.key} className="list-group-item px-0 d-flex align-items-center justify-content-between gap-3">
          <Link to={action.route} className="fw-semibold">
            {action.label}
          </Link>
          <span className="text-end text-nowrap">
            <span className="h5 mb-0 tabular-nums">{formatNumber(action.count)}</span>
            {action.overdue > 0 && (
              <span className="d-block small text-danger">
                <i className="bi bi-exclamation-circle me-1" aria-hidden="true" />
                {formatNumber(action.overdue)} overdue
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface BarRow {
  key: string;
  label: string;
  count: number;
}

/** Horizontal bars. The label and figure are text, so the bar itself is decoration for screen readers. */
function BarList({ label, rows, whole, showPercent = false }: { label: string; rows: BarRow[]; whole: number; showPercent?: boolean }) {
  return (
    <ol className="list-unstyled d-flex flex-column gap-3 mb-0" aria-label={label}>
      {rows.map((row) => {
        const percent = percentOf(row.count, whole);
        return (
          <li key={row.key}>
            <div className="d-flex justify-content-between gap-3 mb-1">
              <span>{row.label}</span>
              <span className="tabular-nums text-nowrap">
                {formatNumber(row.count)}
                {showPercent && <span className="text-secondary"> ({String(percent)}%)</span>}
              </span>
            </div>
            <div className="progress" aria-hidden="true" style={{ height: '0.75rem' }}>
              <div className="progress-bar" style={{ width: `${String(percent)}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A column per day with a text summary and the same figures as a table for screen readers and keyboard users. */
function ClaimsPerDay({ days }: { days: OverviewDto['claimsPerDay'] }) {
  const total = days.reduce((sum, day) => sum + day.count, 0);
  if (total === 0) return <EmptyState title="No claims submitted in the last 30 days" icon="bi-calendar3" />;

  const highest = Math.max(...days.map((day) => day.count));
  const busiest = days.find((day) => day.count === highest);
  const first = days[0];
  const last = days[days.length - 1];
  return (
    <>
      <p className="mb-3">
        {formatNumber(total)} {total === 1 ? 'claim' : 'claims'} submitted in the last 30 days
        {busiest && `; the busiest day was ${formatDate(busiest.date)} with ${formatNumber(busiest.count)}`}.
      </p>
      <div className="d-flex align-items-end gap-1 border-bottom" style={{ height: '8rem' }} aria-hidden="true">
        {days.map((day) => (
          <div
            key={day.date}
            className={day.count > 0 ? 'flex-fill bg-primary rounded-top' : 'flex-fill'}
            style={{ height: `${String(percentOf(day.count, highest))}%` }}
            title={`${formatDate(day.date)}: ${formatNumber(day.count)}`}
          />
        ))}
      </div>
      <div className="d-flex justify-content-between small text-secondary mt-1" aria-hidden="true">
        <span>{first && formatDate(first.date)}</span>
        <span>{last && formatDate(last.date)}</span>
      </div>
      <details className="mt-3">
        <summary>Show claims per day as a table</summary>
        <table className="table table-sm mt-2 mb-0">
          <caption className="visually-hidden">Claims submitted per day, last 30 days</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col" className="text-end">
                Claims
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td>{formatDate(day.date)}</td>
                <td className="text-end tabular-nums">{formatNumber(day.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
