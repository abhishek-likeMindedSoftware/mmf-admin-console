import { EmptyState, StatusBadge } from '@mmf/shared';
import type { ClaimFormQuestion, ClaimFormVersion } from '@/api/claimFormsApi';
import { claimFieldTypeLabels } from './claimFieldTypes';

export interface ClaimQuestionTableProps {
  version: ClaimFormVersion;
  /** Shows Edit and Hide on each row (a draft the caller may change). */
  editable?: boolean;
  onEdit?: (question: ClaimFormQuestion) => void;
  onRemove?: (question: ClaimFormQuestion) => void;
}

/** One version of a college's claim questions: Our Claim Questions edits it, the Institution detail page shows it read-only. */
export function ClaimQuestionTable({ version, editable = false, onEdit, onRemove }: ClaimQuestionTableProps) {
  if (version.questions.length === 0) return <EmptyState title="No questions yet" icon="bi-question-circle" />;
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <caption className="visually-hidden">Claim questions</caption>
        <thead>
          <tr>
            <th scope="col">Question</th>
            <th scope="col">Answer</th>
            <th scope="col">Required</th>
            <th scope="col">Sent to the college</th>
            <th scope="col">Source</th>
            {editable && <th scope="col"><span className="visually-hidden">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {version.questions.map((q) => (
            <tr key={q.questionId} className={q.isActive ? '' : 'text-secondary'}>
              <td>
                <div className={q.isActive ? 'fw-semibold' : 'text-decoration-line-through'}>{q.label}</div>
                {q.helpText && <div className="small text-secondary">{q.helpText}</div>}
                {q.hasShowRule && <div className="small text-secondary">Shown only for some answers</div>}
                {!q.isActive && <div className="small">Hidden from students</div>}
              </td>
              <td>{claimFieldTypeLabels[q.fieldType] ?? q.fieldType}</td>
              <td>{q.isRequired ? 'Required' : 'Optional'}</td>
              <td>{q.includeInDelivery ? 'Yes' : 'No'}</td>
              <td>{q.isShared ? <StatusBadge status="Standard" label="DHE standard" /> : <StatusBadge status="Custom" label="Our own" />}</td>
              {editable && (
                <td className="text-end text-nowrap">
                  <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => onEdit?.(q)}>Edit</button>
                  {q.isActive && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onRemove?.(q)}>Hide</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
