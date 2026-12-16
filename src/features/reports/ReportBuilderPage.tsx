import { skipToken } from '@reduxjs/toolkit/query';
import {
  CheckboxGroup,
  DateInput,
  type DatasetDto,
  type DatasetFieldDto,
  ErrorState,
  formatDateTime,
  formatNumber,
  LoadingPlaceholder,
  PageHeader,
  type ReportAggregate,
  type ReportBuilderQuery,
  type ReportChartType,
  type ReportFilterOp,
  type ReportFilterRule,
  type SavedReportDto,
  SectionCard,
  toApiError,
  useErrorMessage,
} from '@mmf/shared';
import { type FormEvent, useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  downloadReportBuilder,
  useDeleteSavedReportMutation,
  useReportDatasetsQuery,
  useRunReportBuilderMutation,
  useSavedReportQuery,
} from '@/api/reportBuilderApi';
import { useAppSelector } from '@/app/hooks';
import { paths } from '@/app/paths';
import { selectUser } from '@/auth/sessionSlice';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import {
  AGGREGATE_LABELS,
  blankFilter,
  CHART_LABELS,
  draftProblems,
  emptyQuery,
  groupChoices,
  MAX_GROUP_FIELDS,
  MAX_VALUES,
  opLabel,
  opsFor,
  withOp,
} from './reportBuilder';
import { DownloadButtons, ReportChart, ReportTable } from './ReportView';
import { SaveReportOffcanvas } from './SaveReportOffcanvas';

/**
 * `/report-builder` and `/report-builder/:savedReportId` (DHE_CONSOLE_PLAN.md section 8.3 "Report builder", C10): group a dataset
 * by up to three fields, count or sum each group, filter, chart, download, and save the definition. The datasets are the ones the
 * caller's role may use; a college user's rows are their own college's.
 */
export function ReportBuilderPage() {
  const { savedReportId } = useParams();
  const datasets = useReportDatasetsQuery();
  const saved = useSavedReportQuery(savedReportId ?? skipToken);

  const loading = datasets.isLoading || (savedReportId !== undefined && saved.isLoading);
  const failure = datasets.error ?? (savedReportId ? saved.error : undefined);
  const first = datasets.data?.[0];

  return loading ? (
    <>
      <PageHeader title="Report Builder" />
      <LoadingPlaceholder label="Loading the report builder" lines={8} />
    </>
  ) : failure || !first ? (
    <>
      <PageHeader title="Report Builder" breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Reports', to: paths.reports }, { label: 'Report Builder' }]} />
      <ErrorState
        error={failure}
        title={savedReportId ? 'We could not open this saved report' : 'We could not load the report builder'}
        onRetry={() => void (savedReportId ? saved.refetch() : datasets.refetch())}
      />
    </>
  ) : (
    <Builder
      key={savedReportId ?? 'new'}
      datasets={datasets.data ?? [first]}
      first={first}
      saved={savedReportId ? (saved.data ?? null) : null}
    />
  );
}

interface BuilderProps {
  datasets: DatasetDto[];
  /** The first dataset, the default for a new report. */
  first: DatasetDto;
  saved: SavedReportDto | null;
}

function Builder({ datasets, first, saved }: BuilderProps) {
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const messageFor = useErrorMessage();
  const [draft, setDraft] = useState<ReportBuilderQuery>(() => saved?.definition ?? emptyQuery(first));
  const [ran, setRan] = useState<ReportBuilderQuery | null>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState<'update' | 'new' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [run, result] = useRunReportBuilderMutation();
  const [deleteReport, deleted] = useDeleteSavedReportMutation();

  const dataset = datasets.find((item) => item.dataset === draft.dataset) ?? first;
  const problems = draftProblems(draft);
  const report = result.data;
  const error = result.error ? toApiError(result.error) : null;
  const errorMessages = error ? [error.message, ...Object.values(error.fieldErrors).flat()] : [];
  const title = saved?.name ?? 'Report Builder';

  const update = (patch: Partial<ReportBuilderQuery>) => setDraft((current) => ({ ...current, ...patch }));

  const onRun = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problems.length === 0) {
      setRan(draft);
      void run(draft);
    }
  };

  const onDelete = async () => {
    if (!saved) return;
    const response = await deleteReport(saved.id);
    if (!('error' in response)) void navigate(paths.reports);
  };

  return (
    <>
      <PageHeader
        title={title}
        subtitle={saved ? `Saved by ${saved.owner.displayName}. Last changed ${formatDateTime(saved.updatedAt)}.` : 'Group, count and sum program data.'}
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Reports', to: paths.reports }, { label: title }]}
        actions={
          <div className="d-flex flex-wrap gap-2 align-items-start">
            {report && ran && <DownloadButtons onDownload={(format) => downloadReportBuilder(ran, format)} />}
            {saved?.canEdit && (
              <button type="button" className="btn btn-primary" onClick={() => setSaving('update')}>
                <i className="bi bi-floppy me-2" aria-hidden="true" />
                Save changes
              </button>
            )}
            <button type="button" className={saved?.canEdit ? 'btn btn-outline-primary' : 'btn btn-primary'} onClick={() => setSaving('new')}>
              <i className="bi bi-bookmark-plus me-2" aria-hidden="true" />
              {saved ? 'Save as new' : 'Save report'}
            </button>
            {saved?.canEdit && (
              <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmDelete(true)}>
                <i className="bi bi-trash me-2" aria-hidden="true" />
                Delete
              </button>
            )}
          </div>
        }
      />
      <div className="row g-4">
        <div className="col-12 col-xl-4">
          <SectionCard title="Definition">
            <form noValidate onSubmit={onRun}>
              <DatasetSelect
                datasets={datasets}
                value={draft.dataset}
                onChange={(next) => {
                  const chosen = datasets.find((item) => item.dataset === next);
                  if (chosen) setDraft(emptyQuery(chosen));
                  result.reset();
                }}
              />
              <GroupFields
                legend="Rows"
                hint="Each different value gets a row."
                dataset={dataset}
                draft={draft}
                slot="rows"
                onChange={(rows) => update({ rows })}
              />
              <GroupFields
                legend="Columns (optional)"
                hint="Each different value gets its own column."
                dataset={dataset}
                draft={draft}
                slot="columns"
                onChange={(columns) => update({ columns })}
              />
              <ValueList dataset={dataset} draft={draft} onChange={(values) => update({ values })} />
              <FilterList dataset={dataset} draft={draft} onChange={(filters) => update({ filters })} />
              <ChartSelect value={draft.chartType} onChange={(chartType) => update({ chartType })} />
              <div aria-live="polite">
                {tried && problems.length > 0 && (
                  <ul className="alert alert-danger ps-4">
                    {problems.map((problem) => (
                      <li key={problem}>{problem}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="submit" className="btn btn-primary w-100" disabled={result.isLoading} aria-busy={result.isLoading}>
                <i className="bi bi-play-fill me-2" aria-hidden="true" />
                Run report
              </button>
            </form>
          </SectionCard>
        </div>
        <div className="col-12 col-xl-8 d-flex flex-column gap-4">
          {error ? (
            <div className="alert alert-danger mb-0" role="alert">
              <p className="fw-semibold mb-1">We could not run this report</p>
              <ul className="mb-0">
                {[...new Set(errorMessages)].map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          ) : !report ? (
            <SectionCard title="Results">
              <p className="mb-0">Choose the fields, then select Run report.</p>
            </SectionCard>
          ) : (
            <>
              {report.truncated && (
                <p className="alert alert-info mb-0">
                  Showing the first {formatNumber(report.rows.length)} of {formatNumber(report.rowCount)} rows. Add a filter to see the
                  rest.
                </p>
              )}
              {report.chart && report.rows.length > 0 && (
                <SectionCard title="Chart">
                  <ReportChart report={report} />
                </SectionCard>
              )}
              <SectionCard title="Table" description={`Generated ${formatDateTime(report.generatedAt)}.`}>
                <ReportTable report={report} />
              </SectionCard>
            </>
          )}
        </div>
      </div>

      {saving && (
        <SaveReportOffcanvas
          definition={draft}
          report={saving === 'update' ? saved : null}
          canShare={!user?.institution}
          onClose={() => setSaving(null)}
          onSaved={(next) => {
            setSaving(null);
            void navigate(paths.savedReport(next.id), { replace: next.id === saved?.id });
          }}
        />
      )}
      {confirmDelete && saved && (
        <ConfirmOffcanvas
          title={`Delete ${saved.name}?`}
          confirmLabel="Delete report"
          busy={deleted.isLoading}
          error={deleted.error ? messageFor(deleted.error) : undefined}
          onConfirm={() => void onDelete()}
          onClose={() => setConfirmDelete(false)}
        >
          <p>The saved report is removed for you and everyone it is shared with. The data it reports on does not change.</p>
        </ConfirmOffcanvas>
      )}
    </>
  );
}

function DatasetSelect({ datasets, value, onChange }: { datasets: DatasetDto[]; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        Dataset
      </label>
      <select id={id} className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {datasets.map((item) => (
          <option key={item.dataset} value={item.dataset}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ChartSelect({ value, onChange }: { value: ReportChartType; onChange: (value: ReportChartType) => void }) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        Chart
      </label>
      <select id={id} className="form-select" value={value} onChange={(event) => onChange(event.target.value as ReportChartType)}>
        {(Object.keys(CHART_LABELS) as ReportChartType[]).map((type) => (
          <option key={type} value={type}>
            {CHART_LABELS[type]}
          </option>
        ))}
      </select>
      <div className="form-text">A chart needs exactly one row field.</div>
    </div>
  );
}

interface GroupFieldsProps {
  legend: string;
  hint: string;
  dataset: DatasetDto;
  draft: ReportBuilderQuery;
  slot: 'rows' | 'columns';
  onChange: (keys: string[]) => void;
}

/** The row or column fields: one select per field, a remove button each, and an add button while there is room. */
function GroupFields({ legend, hint, dataset, draft, slot, onChange }: GroupFieldsProps) {
  const keys = draft[slot];
  const room = draft.rows.length + draft.columns.length < MAX_GROUP_FIELDS;
  const next = groupChoices(dataset, draft)[0];
  const labelOf = (key: string) => dataset.fields.find((field) => field.key === key)?.label ?? key;
  return (
    <fieldset className="mb-3">
      <legend className="form-label fw-semibold fs-6 mb-1">{legend}</legend>
      <div className="form-text mt-0 mb-2">{hint}</div>
      {keys.map((key, index) => (
        <div key={key} className="d-flex gap-2 mb-2">
          <select
            className="form-select"
            aria-label={`${legend}: field ${String(index + 1)}`}
            value={key}
            onChange={(event) => onChange(keys.map((item, i) => (i === index ? event.target.value : item)))}
          >
            {groupChoices(dataset, draft, key).map((field) => (
              <option key={field.key} value={field.key}>
                {field.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-label={`Remove ${labelOf(key)} from ${slot}`}
            onClick={() => onChange(keys.filter((_, i) => i !== index))}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
      ))}
      {room && next && (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...keys, next.key])}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add {slot === 'rows' ? 'a row' : 'a column'} field
        </button>
      )}
    </fieldset>
  );
}

function ValueList({ dataset, draft, onChange }: { dataset: DatasetDto; draft: ReportBuilderQuery; onChange: (values: ReportBuilderQuery['values']) => void }) {
  const numbers = dataset.fields.filter((field) => field.aggregatable);
  const values = draft.values;
  const set = (index: number, aggregate: ReportAggregate, field: string | null) =>
    onChange(values.map((value, i) => (i === index ? { aggregate, field: aggregate === 'count' ? null : (field ?? numbers[0]?.key ?? null) } : value)));
  return (
    <fieldset className="mb-3">
      <legend className="form-label fw-semibold fs-6 mb-1">Values</legend>
      <div className="form-text mt-0 mb-2">What each cell shows. With no value, each cell is a count of rows.</div>
      {values.map((value, index) => (
        <div key={index} className="d-flex flex-wrap gap-2 mb-2">
          <select
            className="form-select w-auto flex-grow-1"
            aria-label={`Value ${String(index + 1)}: type`}
            value={value.aggregate}
            onChange={(event) => set(index, event.target.value as ReportAggregate, value.field)}
          >
            {(Object.keys(AGGREGATE_LABELS) as ReportAggregate[])
              .filter((aggregate) => aggregate === 'count' || numbers.length > 0)
              .map((aggregate) => (
                <option key={aggregate} value={aggregate}>
                  {AGGREGATE_LABELS[aggregate]}
                </option>
              ))}
          </select>
          {value.aggregate !== 'count' && (
            <select
              className="form-select w-auto flex-grow-1"
              aria-label={`Value ${String(index + 1)}: field`}
              value={value.field ?? ''}
              onChange={(event) => set(index, value.aggregate, event.target.value)}
            >
              {numbers.map((field) => (
                <option key={field.key} value={field.key}>
                  {field.label}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-label={`Remove value ${String(index + 1)}`}
            onClick={() => onChange(values.filter((_, i) => i !== index))}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
      ))}
      {values.length < MAX_VALUES && (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...values, { aggregate: 'count', field: null }])}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add a value
        </button>
      )}
    </fieldset>
  );
}

function FilterList({ dataset, draft, onChange }: { dataset: DatasetDto; draft: ReportBuilderQuery; onChange: (filters: ReportFilterRule[]) => void }) {
  const fields = dataset.fields.filter((field) => field.groupable);
  const first = fields[0];
  const filters = draft.filters;
  const replace = (index: number, rule: ReportFilterRule) => onChange(filters.map((item, i) => (i === index ? rule : item)));
  return (
    <fieldset className="mb-3">
      <legend className="form-label fw-semibold fs-6 mb-1">Filters (optional)</legend>
      {filters.map((rule, index) => {
        const field = fields.find((item) => item.key === rule.field) ?? first;
        if (!field) return null;
        return (
          <div key={index} className="border rounded p-2 mb-2">
            <div className="d-flex flex-wrap gap-2 mb-2">
              <select
                className="form-select w-auto flex-grow-1"
                aria-label={`Filter ${String(index + 1)}: field`}
                value={field.key}
                onChange={(event) => {
                  const chosen = fields.find((item) => item.key === event.target.value);
                  if (chosen) replace(index, blankFilter(chosen));
                }}
              >
                {fields.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
              <select
                className="form-select w-auto flex-grow-1"
                aria-label={`Filter ${String(index + 1)}: operator`}
                value={rule.op}
                onChange={(event) => replace(index, withOp(rule, event.target.value as ReportFilterOp))}
              >
                {opsFor(field.type).map((op) => (
                  <option key={op} value={op}>
                    {opLabel(op, field.type)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline-secondary"
                aria-label={`Remove filter ${String(index + 1)}`}
                onClick={() => onChange(filters.filter((_, i) => i !== index))}
              >
                <i className="bi bi-x-lg" aria-hidden="true" />
              </button>
            </div>
            <FilterValues field={field} rule={rule} number={index + 1} onChange={(values) => replace(index, { ...rule, values })} />
          </div>
        );
      })}
      {first && (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...filters, blankFilter(first)])}>
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Add a filter
        </button>
      )}
    </fieldset>
  );
}

/** The value inputs a filter needs: choices for fixed values, dates for dates, text otherwise (comma-separated for "any of"). */
function FilterValues({ field, rule, number, onChange }: { field: DatasetFieldDto; rule: ReportFilterRule; number: number; onChange: (values: string[]) => void }) {
  const label = (part?: string) => `Filter ${String(number)}: ${part ?? 'value'}`;
  const options = field.options ?? [];

  if (options.length > 0 && rule.op === 'in') {
    return (
      <CheckboxGroup
        compact
        legend={label('values')}
        options={options.map((option) => ({ value: option.code, label: option.label }))}
        value={rule.values.filter(Boolean)}
        onChange={(values) => onChange(values.length > 0 ? values : [''])}
      />
    );
  }

  if (options.length > 0) {
    return (
      <select className="form-select" aria-label={label()} value={rule.values[0] ?? ''} onChange={(event) => onChange([event.target.value])}>
        <option value="">Choose a value</option>
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === 'date') {
    const parts = rule.op === 'between' ? ['from', 'to'] : [undefined];
    return (
      <div className="d-flex flex-wrap gap-2">
        {parts.map((part, i) => (
          <DateInput
            key={part ?? 'value'}
            aria-label={label(part)}
            value={rule.values[i] ?? ''}
            onChange={(value) => onChange(rule.values.map((item, j) => (j === i ? value : item)))}
          />
        ))}
      </div>
    );
  }

  if (rule.op === 'between') {
    return (
      <div className="d-flex gap-2">
        {['from', 'to'].map((part, i) => (
          <input
            key={part}
            className="form-control"
            inputMode="numeric"
            aria-label={label(part)}
            value={rule.values[i] ?? ''}
            onChange={(event) => onChange(rule.values.map((item, j) => (j === i ? event.target.value : item)))}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <input
        className="form-control"
        aria-label={label(rule.op === 'in' ? 'values, separated by commas' : undefined)}
        inputMode={field.type === 'text' ? undefined : 'numeric'}
        value={rule.op === 'in' ? rule.values.join(', ') : (rule.values[0] ?? '')}
        onChange={(event) => onChange(rule.op === 'in' ? event.target.value.split(',').map((value) => value.trimStart()) : [event.target.value])}
      />
      {rule.op === 'in' && <div className="form-text">Separate values with commas.</div>}
    </>
  );
}
