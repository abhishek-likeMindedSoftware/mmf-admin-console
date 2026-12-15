import {
  checkForm,
  DynamicForm,
  type DynamicFormState,
  easternToday,
  EmptyState,
  ErrorState,
  type FormLanguage,
  LoadingPlaceholder,
  type PreviewCheckDto,
  type ProfileFormDto,
  type ProfileTemplateDetailDto,
  SectionCard,
  type StudentRef,
  useErrorMessage,
} from '@mmf/shared';
import { useDeferredValue, useId, useRef, useState } from 'react';
import {
  useCheckProfileTemplatePreviewMutation,
  useProfileTemplatePreviewQuery,
  useStudentLookupQuery,
} from '@/api/profileTemplatesApi';
import { useCan } from '@/auth/useCan';

/** "sectionKey|entryId|questionKey:code" for every error, to compare the browser's and the API's checks. */
const errorSet = (errors: PreviewCheckDto['errors']) =>
  new Set(
    errors.flatMap((error) =>
      error.codes.map((code) => `${error.sectionKey}|${error.entryId ?? ''}|${error.questionKey}:${code}`),
    ),
  );

/** Whether the browser, checking the same values, finds exactly the errors and results the API found. */
function sameAsBrowser(form: ProfileFormDto, state: DynamicFormState, server: PreviewCheckDto, today: string) {
  const local = checkForm(form, state.values, state.entries, today);
  const [a, b] = [errorSet(local.errors), errorSet(server.errors)];
  const errorsMatch = a.size === b.size && [...a].every((item) => b.has(item));
  const keys = new Set([...Object.keys(local.calculated), ...Object.keys(server.calculated)]);
  const resultsMatch = [...keys].every(
    (key) => JSON.stringify(local.calculated[key] ?? null) === JSON.stringify(server.calculated[key] ?? null),
  );
  return errorsMatch && resultsMatch;
}

const languages: { value: FormLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'ru', label: 'Russian' },
];

const SEARCH_MIN = 2;

/**
 * The Preview tab: the template as a person sees it, in any language, empty or with a student's current values. Inputs
 * work so rules show and hide questions live; nothing is saved. Institution users preview the questions only.
 */
export function TemplatePreview({ template }: { template: ProfileTemplateDetailDto }) {
  const canPickStudent = useCan()('students.view');
  const [lang, setLang] = useState<FormLanguage>('en');
  const [student, setStudent] = useState<StudentRef | null>(null);
  const [search, setSearch] = useState('');
  const term = useDeferredValue(search.trim());
  const ids = useId();
  const matches = useStudentLookupQuery(term, { skip: !canPickStudent || term.length < SEARCH_MIN });
  const preview = useProfileTemplatePreviewQuery({ id: template.id, studentId: student?.studentId ?? null, lang });
  const [runCheck, checking] = useCheckProfileTemplatePreviewMutation();
  const messageFor = useErrorMessage();
  const formState = useRef<DynamicFormState>({ values: {}, entries: {} });
  const [check, setCheck] = useState<{ formKey: string; result: PreviewCheckDto; agrees: boolean } | null>(null);
  const today = easternToday();
  const formKey = preview.data
    ? `${preview.data.templateCode}-${String(preview.data.templateVersion)}-${student?.studentId ?? 'empty'}-${lang}-${String(preview.fulfilledTimeStamp)}`
    : '';
  const shownCheck = check?.formKey === formKey ? check : null;

  const onValuesChange = (state: DynamicFormState) => {
    formState.current = state;
    // A change makes the last check out of date.
    setCheck((current) => (current?.formKey === formKey ? null : current));
  };

  const checkWithServer = async () => {
    if (!preview.data) return;
    const state = formState.current;
    const response = await runCheck({
      id: template.id,
      body: { lang, studentId: student?.studentId ?? null, values: state.values, entries: state.entries },
    });
    if ('data' in response && response.data) {
      setCheck({ formKey, result: response.data, agrees: sameAsBrowser(preview.data, state, response.data, today) });
    }
  };

  return (
    <div className="row g-4">
      <div className="col-12">
        <SectionCard title="Preview as">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-4">
              <label htmlFor={`${ids}-lang`} className="form-label fw-semibold">
                Language
              </label>
              <select
                id={`${ids}-lang`}
                className="form-select"
                value={lang}
                onChange={(event) => setLang(event.target.value as FormLanguage)}
              >
                {languages.map((language) => (
                  <option key={language.value} value={language.value}>
                    {language.label}
                  </option>
                ))}
              </select>
            </div>
            {canPickStudent && (
              <div className="col-12 col-md-8">
                {student ? (
                  <div>
                    <span className="form-label fw-semibold d-block">Student</span>
                    <span className="me-2">
                      {student.displayName} (SASID ending {student.sasidLast4})
                    </span>
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStudent(null)}>
                      Show it empty
                    </button>
                  </div>
                ) : (
                  <>
                    <label htmlFor={`${ids}-student`} className="form-label fw-semibold">
                      Fill with a student&apos;s answers
                    </label>
                    <input
                      id={`${ids}-student`}
                      type="search"
                      className="form-control"
                      placeholder="Search by name or SASID"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </>
                )}
              </div>
            )}
          </div>
          {!student && term.length >= SEARCH_MIN && (
            <div className="list-group mt-2" aria-live="polite">
              {matches.data?.length === 0 && <p className="text-secondary mb-0">No students match.</p>}
              {matches.data?.map((match) => (
                <button
                  key={match.studentId}
                  type="button"
                  className="list-group-item list-group-item-action"
                  onClick={() => {
                    setStudent(match);
                    setSearch('');
                  }}
                >
                  {match.displayName} <span className="text-secondary">(SASID ending {match.sasidLast4})</span>
                </button>
              ))}
            </div>
          )}
          <p className="small text-secondary mt-3 mb-0">
            Try answers here to see rules show and hide questions. Nothing you enter is saved.
          </p>
          {preview.data && preview.data.sections.length > 0 && (
            <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                disabled={checking.isLoading}
                aria-busy={checking.isLoading}
                onClick={() => void checkWithServer()}
              >
                <i className="bi bi-shield-check me-1" aria-hidden="true" />
                Check with the server
              </button>
              <div aria-live="polite" className="small">
                {checking.error ? (
                  <span className="text-danger">{messageFor(checking.error)}</span>
                ) : shownCheck ? (
                  <>
                    {shownCheck.result.errors.length === 0
                      ? 'The server found no problems.'
                      : `The server found ${String(shownCheck.result.errors.length)} ${shownCheck.result.errors.length === 1 ? 'problem' : 'problems'}, shown on the questions.`}{' '}
                    {shownCheck.agrees ? (
                      <span className="text-success">The browser and the server agree.</span>
                    ) : (
                      <span className="text-danger">
                        The browser and the server disagree. Report this to the DHE team.
                      </span>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          )}
        </SectionCard>
      </div>
      <div className="col-12">
        {preview.isFetching && !preview.data ? (
          <LoadingPlaceholder label="Building the preview" lines={6} />
        ) : preview.error ? (
          <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
        ) : !preview.data || preview.data.sections.length === 0 ? (
          <EmptyState title="Nothing to preview yet" description="Add a section on the Build tab." icon="bi-eye" />
        ) : (
          <DynamicForm
            key={formKey}
            form={preview.data}
            sandbox
            today={today}
            onValuesChange={onValuesChange}
            serverErrors={shownCheck?.result.errors}
          />
        )}
      </div>
    </div>
  );
}
