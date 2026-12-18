import {
  type ChannelDto,
  EmptyState,
  ErrorState,
  type InstitutionDetailDto,
  type InstitutionDto,
  BusyIndicator,
  PageHeader,
  type ProgramRefDto,
  SectionCard,
  StatCard,
  StatusBadge,
  formatNumber,
  humanize,
} from '@mmf/shared';
import { type ReactNode, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { baseApi } from '@/api/baseApi';
import { useClaimFormQuery } from '@/api/claimFormsApi';
import { institutionGridResource, useInstitutionDetailQuery, useInstitutionHistoryQuery } from '@/api/institutionsApi';
import { type InstitutionTab, paths } from '@/app/paths';
import { useAppDispatch } from '@/app/hooks';
import { useCan } from '@/auth/useCan';
import { AuditTable } from '@/components/AuditTable';
import { Pager } from '@/components/Pager';
import { DataGrid, type GridColumn } from '@/components/grid';
import { ClaimQuestionTable } from '@/features/claim-forms/ClaimQuestionTable';
import { claimColumns, claimHref, claimKey, claimViews } from '@/features/claims/claimColumns';
import { channelLabel } from '@/features/deliveries/deliveryLabels';
import { offerColumns, offerHref, offerKey } from '@/features/offer-files/offerColumns';
import { ReferenceOffcanvas } from '@/features/reference/ReferenceOffcanvas';
import { editColumn, institutionsConfig, programsConfig } from '@/features/reference/referenceSets';
import { pageCount } from '@/features/students/student360';
import { INSTITUTION_TABS, filteredGridHref, isInstitutionTab } from './institutionTabs';

/** The college is the page, so its own column is left out of the Programs and Offers tabs. */
const collegeProgramColumns = programsConfig.columns.filter((column) => column.field !== 'institutionCode');
const collegeOfferColumns = offerColumns.filter((column) => column.field !== 'institution.code');
const collegeClaimColumns = claimColumns.filter((column) => column.field !== 'institution');
const programKey = (program: ProgramRefDto) => program.id;

/**
 * `/reference/institutions/:id/:tab?` Institution detail (DHE_CONSOLE_PLAN.md section 11, C8): one college's profile,
 * delivery channel and figures, and its programs, claim questions, offers, claims and history. DHE staff only.
 */
export function InstitutionPage() {
  const { id = '', tab } = useParams();
  const detail = useInstitutionDetailQuery(id);

  if (tab !== undefined && !isInstitutionTab(tab)) return <Navigate to={paths.institution(id)} replace />;
  if (detail.isLoading) return <BusyIndicator label="Loading the college" />;
  if (detail.error || !detail.data) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />;
  return <Institution detail={detail.data} tab={tab ?? 'overview'} />;
}

function Institution({ detail, tab }: { detail: InstitutionDetailDto; tab: InstitutionTab }) {
  const can = useCan();
  const [editing, setEditing] = useState(false);
  const { institution, counts } = detail;

  return (
    <>
      <PageHeader
        title={institution.name}
        subtitle={
          <span className="d-flex flex-wrap align-items-center gap-2">
            <span className="font-monospace">{institution.code}</span>
            <span>{humanize(institution.segment)}</span>
            <span className="text-secondary">{humanize(institution.region)} region</span>
            {institution.isParticipating ? (
              <StatusBadge status="Active" label="Participating" />
            ) : (
              <StatusBadge status="Inactive" label="Not participating" />
            )}
            {!institution.isActive && <StatusBadge status="Inactive" label="Deactivated" />}
          </span>
        }
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Institutions', to: paths.reference('institutions') },
          { label: institution.shortName },
        ]}
        actions={
          <div className="d-flex flex-wrap gap-2">
            {can('reference.edit') && (
              <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
                Edit college
              </button>
            )}
            {institution.websiteUrl && (
              <a className="btn btn-outline-primary" href={institution.websiteUrl} target="_blank" rel="noopener noreferrer">
                Website <i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true" />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        }
      />

      <nav aria-label="College" className="mb-4">
        <ul className="nav nav-tabs">
          {INSTITUTION_TABS.map((item) => {
            const count = item.count?.(counts) ?? null;
            return (
              <li key={item.value} className="nav-item">
                <Link
                  to={paths.institution(institution.id, item.value)}
                  className={`nav-link ${tab === item.value ? 'active' : ''}`}
                  aria-current={tab === item.value ? 'page' : undefined}
                >
                  {item.label}
                  {count !== null && <span className="badge text-bg-light border ms-2">{formatNumber(count)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {tab === 'overview' && <OverviewTab detail={detail} />}
      {tab === 'programs' && <ProgramsTab institution={institution} />}
      {tab === 'claim-questions' && <ClaimQuestionsTab institution={institution} />}
      {tab === 'offers' && (
        <DataGrid
          resource={institutionGridResource(institution.id, 'offers')}
          label="Offers"
          columns={collegeOfferColumns}
          rowKey={offerKey}
          rowHref={offerHref}
          searchPlaceholder="Student, SASID or program"
          emptyTitle="No offers from this college"
        />
      )}
      {tab === 'claims' && (
        <DataGrid
          resource={institutionGridResource(institution.id, 'claims')}
          label="Claims"
          columns={collegeClaimColumns}
          rowKey={claimKey}
          rowHref={claimHref}
          views={claimViews}
          searchPlaceholder="Claim number, student or SASID"
          emptyTitle="No claims for this college yet"
        />
      )}
      {tab === 'history' && <HistoryTab institutionId={institution.id} />}

      {editing && <ReferenceOffcanvas config={institutionsConfig} item={institution} onClose={() => setEditing(false)} />}
    </>
  );
}

function OverviewTab({ detail }: { detail: InstitutionDetailDto }) {
  const can = useCan();
  const { institution, channel, counts, currentTerm } = detail;
  const failedDeliveriesHref = filteredGridHref(paths.deliveries, [
    { field: 'institution', op: 'eq', values: [institution.shortName] },
    { field: 'status', op: 'eq', values: ['Failed'] },
  ]);
  const usersHref = filteredGridHref(paths.users, [{ field: 'institution.code', op: 'eq', values: [institution.code] }]);

  return (
    <div className="row g-4">
      <div className="col-12">
        <SectionCard
          title={currentTerm ? `This term: ${currentTerm.termName}` : 'This term'}
          description="Offers leave out superseded and withdrawn ones. Claims count those sent to the college."
        >
          {currentTerm ? (
            <div className="row g-3">
              <div className="col-6 col-lg">
                <StatCard label="Offers" value={currentTerm.offers} to={paths.institution(institution.id, 'offers')} />
              </div>
              <div className="col-6 col-lg">
                <StatCard label="Offers claimed" value={currentTerm.offersClaimed} />
              </div>
              <div className="col-6 col-lg">
                <StatCard label="Claims submitted" value={currentTerm.claimsSubmitted} to={paths.institution(institution.id, 'claims')} />
              </div>
              <div className="col-6 col-lg">
                <StatCard label="Confirmed by the college" value={currentTerm.claimsAcknowledged} />
              </div>
              <div className="col-12 col-lg">
                <StatCard
                  label="Failed deliveries"
                  value={currentTerm.failedDeliveries}
                  to={can('deliveries.view') && currentTerm.failedDeliveries > 0 ? failedDeliveriesHref : undefined}
                />
              </div>
            </div>
          ) : (
            <EmptyState title="No term is current" description="Make a term current in Reference Data to see its figures." icon="bi-calendar" />
          )}
        </SectionCard>
      </div>

      <div className="col-12 col-xl-7">
        <SectionCard title="College">
          <dl className="row small mb-0">
            <Item label="Code">
              <span className="font-monospace">{institution.code}</span>
            </Item>
            <Item label="Name">{institution.name}</Item>
            <Item label="Short name">{institution.shortName}</Item>
            <Item label="Portal address">
              <span className="font-monospace">{institution.slug}</span>
            </Item>
            <Item label="Segment">{humanize(institution.segment)}</Item>
            <Item label="Region">{humanize(institution.region)}</Item>
            <Item label="In Direct Admissions this year">{institution.isParticipating ? 'Yes' : 'No'}</Item>
            <Item label="Active">{institution.isActive ? 'Yes' : 'No'}</Item>
            <Item label="Housing">{institution.housingAvailable ? 'On-campus housing available' : 'No on-campus housing'}</Item>
            <Item label="Program choice">
              {institution.allowMultiplePrograms ? 'Students may choose more than one program' : 'Students choose one program'}
            </Item>
            <Item label="Undergraduates">
              {institution.undergraduateEnrollment === null ? (
                <NotGiven />
              ) : (
                <>
                  {formatNumber(institution.undergraduateEnrollment)} <span className="text-secondary">(sample figure)</span>
                </>
              )}
            </Item>
            <Item label="Programs">
              {formatNumber(counts.programs)}{' '}
              <span className="text-secondary">({formatNumber(counts.directAdmissionPrograms)} active with direct admission)</span>
            </Item>
            <Item label="Console users">
              {can('users.manage') ? <Link to={usersHref}>{formatNumber(counts.users)}</Link> : formatNumber(counts.users)}
            </Item>
          </dl>
        </SectionCard>
      </div>

      <div className="col-12 col-xl-5">
        <SectionCard title="Address and contact">
          <dl className="row small mb-0">
            <Item label="Address">
              <Address institution={institution} />
            </Item>
            <Item label="Website">
              {institution.websiteUrl ? (
                <a href={institution.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-break">
                  {institution.websiteUrl}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              ) : (
                <NotGiven />
              )}
            </Item>
            <Item label="Admissions email">
              {institution.admissionsEmail ? (
                <a href={`mailto:${institution.admissionsEmail}`} className="text-break">
                  {institution.admissionsEmail}
                </a>
              ) : (
                <NotGiven />
              )}
            </Item>
            <Item label="Admissions phone">
              {institution.admissionsPhone ? <a href={`tel:${institution.admissionsPhone}`}>{institution.admissionsPhone}</a> : <NotGiven />}
            </Item>
          </dl>
        </SectionCard>
      </div>

      <div className="col-12 col-xl-7">
        <SectionCard title="Portal profile" description="What students read about the college in Explore.">
          <h3 className="h6">Overview</h3>
          {institution.overview ? <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>{institution.overview}</p> : <p className="mb-3"><NotGiven /></p>}
          <h3 className="h6">Highlights</h3>
          <Highlights text={institution.highlights} />
        </SectionCard>
      </div>

      <div className="col-12 col-xl-5">
        <SectionCard title="Delivery channel" description="How claims for this college are sent to it.">
          {channel ? (
            <ChannelDetails channel={channel} />
          ) : (
            <EmptyState
              title="No delivery channel"
              description="Claims for this college cannot be sent until a channel is added in Reference Data."
              icon="bi-send"
            />
          )}
          <p className="small mb-0 mt-3">
            <Link to={paths.reference('channels')}>All delivery channels</Link>
          </p>
        </SectionCard>
      </div>
    </div>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="col-sm-5">{label}</dt>
      <dd className="col-sm-7">{children}</dd>
    </>
  );
}

function NotGiven() {
  return <span className="text-secondary">Not given</span>;
}

function Address({ institution }: { institution: InstitutionDto }) {
  const cityLine = [institution.city, [institution.state, institution.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return (
    <address className="mb-0">
      {institution.addressLine1 ?? <NotGiven />}
      {institution.addressLine2 && <span className="d-block">{institution.addressLine2}</span>}
      <span className="d-block">{cityLine}</span>
    </address>
  );
}

function Highlights({ text }: { text: string | null }) {
  const lines = (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return <p className="mb-0"><NotGiven /></p>;
  return (
    <ul className="mb-0">
      {lines.map((line, index) => (
        <li key={`${String(index)}-${line}`}>{line}</li>
      ))}
    </ul>
  );
}

function ChannelDetails({ channel }: { channel: ChannelDto }) {
  return (
    <dl className="row small mb-0">
      <Item label="Status">
        <StatusBadge status={channel.isActive ? 'Active' : 'Inactive'} />
      </Item>
      <Item label="Type">{channelLabel(channel.channelType)}</Item>
      {channel.channelType === 'Portal' ? (
        <Item label="Where records go">This college's Deliveries page in the console</Item>
      ) : (
        <>
          <Item label="Endpoint">{channel.endpointUrl ? <span className="text-break">{channel.endpointUrl}</span> : <NotGiven />}</Item>
          <Item label="Key vault secret name">
            {channel.secretName ? <span className="font-monospace">{channel.secretName}</span> : <NotGiven />}
          </Item>
        </>
      )}
      <Item label="Payload version">{channel.payloadVersion}</Item>
    </dl>
  );
}

/** The college's programs on the Programs reference grid; administrators add and edit them here. */
function ProgramsTab({ institution }: { institution: InstitutionDto }) {
  const can = useCan();
  const canEdit = can('reference.edit');
  const dispatch = useAppDispatch();
  const resource = institutionGridResource(institution.id, 'programs');
  // undefined: closed; null: adding; a program: editing it.
  const [editing, setEditing] = useState<ProgramRefDto | null | undefined>(undefined);
  const columns = useMemo<GridColumn<ProgramRefDto>[]>(
    () => (canEdit ? [...collegeProgramColumns, editColumn(programsConfig.name, setEditing)] : collegeProgramColumns),
    [canEdit],
  );

  return (
    <>
      <DataGrid
        resource={resource}
        label="Programs"
        columns={columns}
        rowKey={programKey}
        searchPlaceholder="Code or name"
        emptyTitle="No programs for this college"
        toolbar={
          canEdit
            ? () => (
                <button type="button" className="btn btn-outline-primary" onClick={() => setEditing(null)}>
                  <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                  Add program
                </button>
              )
            : undefined
        }
      />
      {editing !== undefined && (
        <ReferenceOffcanvas
          config={programsConfig}
          item={editing}
          defaults={{ institutionCode: institution.code }}
          onSaved={() => dispatch(baseApi.util.invalidateTags([{ type: 'Grid', id: resource }]))}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

/** The claim questions students answer for this college: its own published form, or the DHE standard one it follows. */
function ClaimQuestionsTab({ institution }: { institution: InstitutionDto }) {
  const can = useCan();
  const form = useClaimFormQuery(institution.id);

  if (form.isLoading) return <BusyIndicator label="Loading the claim questions" />;
  if (form.error || !form.data) return <ErrorState error={form.error} onRetry={() => void form.refetch()} />;
  const { usesStandardForm, published, draft } = form.data;

  return (
    <SectionCard
      title={usesStandardForm ? "Uses DHE's standard claim questions" : `${institution.shortName}'s own claim questions`}
      description={
        usesStandardForm
          ? `${institution.shortName} has no questions of its own. Students answer the DHE standard questions below.`
          : published
            ? `Published version ${String(published.version)}${published.publishedBy ? ` by ${published.publishedBy}` : ''}. Students answer these when they claim a spot.`
            : 'Students answer these when they claim a spot.'
      }
      headerActions={
        can('profileTemplates.view') && (
          <Link className="btn btn-outline-primary" to={paths.claimFormsFor(institution.id)}>
            Manage claim questions
          </Link>
        )
      }
    >
      {draft && (
        <p className="alert alert-info small">
          Draft version {draft.version} is open and not live yet. Students see the published questions below.
        </p>
      )}
      {published ? (
        <ClaimQuestionTable version={published} />
      ) : (
        <EmptyState title="No claim questions published" description="Publish a claim form to ask students questions for this college." icon="bi-ui-checks" />
      )}
    </SectionCard>
  );
}

function HistoryTab({ institutionId }: { institutionId: string }) {
  const [page, setPage] = useState(1);
  const history = useInstitutionHistoryQuery({ id: institutionId, page });
  const pages = history.data ? pageCount(history.data.totalCount, history.data.pageSize) : 1;

  return (
    <SectionCard title="History" description="Every change to this college, its programs and its delivery channel. Newest first.">
      {history.isLoading ? (
        <BusyIndicator label="Loading the history" />
      ) : history.error || !history.data ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : (
        <>
          <AuditTable entries={history.data.items} caption="College history" />
          <Pager label="History pages" page={page} pages={pages} busy={history.isFetching} onPage={setPage} />
        </>
      )}
    </SectionCard>
  );
}
