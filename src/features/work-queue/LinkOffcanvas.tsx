import { zodResolver } from '@hookform/resolvers/zod';
import {
  EditOffcanvas,
  FormAlert,
  ReasonField,
  type StudentRef,
  TextField,
  reasonSchema,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useStudentLookupQuery } from '@/api/profileTemplatesApi';
import { useLinkStudentMutation } from '@/api/workQueueApi';

const FORM_ID = 'link-student-form';
/** The student lookup needs at least this many characters (the API returns up to 10 matches). */
const SEARCH_MIN = 2;

const linkSchema = z.object({
  studentId: z.string().min(1, 'Choose the student record.'),
  reason: reasonSchema,
});
type LinkForm = z.infer<typeof linkSchema>;

export interface LinkOffcanvasProps {
  /** The sign-in attempt whose account is linked; every attempt on an item belongs to the same account. */
  linkAttemptId: string;
  accountEmail: string;
  /** The record to link, when the item already names it (a locked account). Otherwise staff search for it. */
  student: StudentRef | null;
  onClose: () => void;
}

/** Links a student account to a record by hand (LinkedByDhe), with the reason the audit log keeps. */
export function LinkOffcanvas({ linkAttemptId, accountEmail, student, onClose }: LinkOffcanvasProps) {
  const messageFor = useErrorMessage();
  const [link, linked] = useLinkStudentMutation();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const matches = useStudentLookupQuery(query, { skip: student !== null || query.length < SEARCH_MIN });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LinkForm>({
    resolver: zodResolver(linkSchema),
    defaultValues: { studentId: student?.studentId ?? '', reason: '' },
  });

  const onSubmit = async ({ studentId, reason }: LinkForm) => {
    const response = await link({ id: studentId, body: { linkAttemptId, reason } });
    if (!('error' in response)) onClose();
  };

  return (
    <EditOffcanvas
      open
      title="Link to a student record"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={linked.isLoading} aria-busy={linked.isLoading}>
            Link
          </button>
        </>
      }
    >
      <p>
        The account <span className="fw-semibold">{accountEmail}</span> will see this record&apos;s offers. Check the
        student&apos;s identity before you link.
      </p>
      <FormAlert message={linked.error ? messageFor(linked.error) : undefined} />
      {!student && (
        <form
          role="search"
          className="mb-3"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search.trim());
          }}
        >
          <TextField
            label="Find the record"
            hint="Name or the last 4 digits of the SASID."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            append={
              <button type="submit" className="btn btn-outline-primary">
                Search
              </button>
            }
          />
        </form>
      )}
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        {student ? (
          <p>
            Record: <span className="fw-semibold">{student.displayName}</span>, SASID ending {student.sasidLast4}
            <input type="hidden" {...register('studentId')} />
          </p>
        ) : (
          <fieldset className="mb-3" aria-describedby={errors.studentId ? 'link-student-error' : undefined}>
            <legend className="form-label fw-semibold fs-6">Student record</legend>
            <div aria-live="polite">
              {matches.isFetching ? (
                <p className="text-secondary">Searching…</p>
              ) : query.length < SEARCH_MIN ? (
                <p className="text-secondary">Search for the student above.</p>
              ) : !matches.data || matches.data.length === 0 ? (
                <p className="text-secondary">No records match.</p>
              ) : (
                matches.data.map((match) => (
                  <div key={match.studentId} className="form-check">
                    <input
                      id={`link-student-${match.studentId}`}
                      className="form-check-input"
                      type="radio"
                      value={match.studentId}
                      {...register('studentId')}
                    />
                    <label className="form-check-label" htmlFor={`link-student-${match.studentId}`}>
                      {match.lastName}, {match.firstName}
                      <span className="text-secondary"> · SASID ending {match.sasidLast4}</span>
                    </label>
                  </div>
                ))
              )}
            </div>
            {errors.studentId && (
              <div id="link-student-error" className="invalid-feedback d-block">
                {errors.studentId.message}
              </div>
            )}
          </fieldset>
        )}
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
