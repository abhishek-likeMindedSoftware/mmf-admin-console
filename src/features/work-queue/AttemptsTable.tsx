import { DateText, type LinkAttemptDto, StatusBadge, formatDate } from '@mmf/shared';

/** Every attempt an account made to find and confirm a record, newest first (work items and the Student 360 Linking tab). */
export function AttemptsTable({ attempts }: { attempts: LinkAttemptDto[] }) {
  if (attempts.length === 0) return <p className="text-secondary mb-0">No attempts recorded.</p>;
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Sign-in attempts</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Step</th>
            <th scope="col">Entered</th>
            <th scope="col">Record found</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          {attempts.map((attempt) => (
            <tr key={attempt.id}>
              <td className="small text-nowrap">
                <DateText value={attempt.occurredAt} />
                <span className="d-block text-secondary">{attempt.accountEmail}</span>
              </td>
              <td>{attempt.step === 'FindRecord' ? 'Find record' : 'Identity questions'}</td>
              <td className="small">
                {attempt.step === 'FindRecord' ? (
                  <>
                    {[attempt.enteredFirstName, attempt.enteredLastName].filter(Boolean).join(' ')}
                    {attempt.enteredDateOfBirth && (
                      <span className="d-block text-secondary">Born {formatDate(attempt.enteredDateOfBirth)}</span>
                    )}
                  </>
                ) : (
                  <span className="text-secondary">
                    {attempt.questionCodesAsked.length > 0
                      ? `${String(attempt.questionCodesAsked.length)} questions`
                      : 'None'}
                  </span>
                )}
              </td>
              <td className="small">
                {attempt.candidate ? (
                  <>
                    {attempt.candidate.displayName}
                    <span className="d-block text-secondary">SASID ending {attempt.candidate.sasidLast4}</span>
                  </>
                ) : (
                  <span className="text-secondary">None</span>
                )}
              </td>
              <td>
                <StatusBadge status={attempt.result} />
                {attempt.failedSetCount > 0 && (
                  <span className="d-block small text-secondary">{attempt.failedSetCount} failed sets</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
