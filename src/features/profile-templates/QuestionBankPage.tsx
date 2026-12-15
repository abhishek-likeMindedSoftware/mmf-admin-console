import {
  EmptyState,
  ErrorState,
  LoadingPlaceholder,
  PageHeader,
  type ProfileQuestionAdminDto,
  SectionCard,
  StatusBadge,
} from '@mmf/shared';
import { useId, useState } from 'react';
import { useLookupsQuery } from '@/api/adminApi';
import { useProfileQuestionsQuery } from '@/api/profileTemplatesApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { fieldTypeLabels } from './labels';
import { QuestionEditOffcanvas } from './QuestionEditOffcanvas';

/**
 * `/profile-questions` Question Bank (plan section 11): every question templates can place, where each is used and
 * how many people answered it. Program and Super Administrators add and edit; other staff read.
 */
export function QuestionBankPage() {
  const questions = useProfileQuestionsQuery();
  const lookups = useLookupsQuery();
  const canEdit = useCan()('profileTemplates.edit');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProfileQuestionAdminDto | 'new' | null>(null);
  const searchId = useId();
  const term = search.trim().toLowerCase();
  const rows = (questions.data?.items ?? []).filter(
    (item) => !term || item.label.toLowerCase().includes(term) || item.questionKey.includes(term),
  );
  const categoryName = (code: string | null) =>
    code ? (lookups.data?.choiceCategories.find((category) => category.code === code)?.name ?? code) : '';

  return (
    <>
      <PageHeader
        title="Question Bank"
        subtitle="Questions are shared: a wording change shows in every template that uses the question."
        breadcrumbs={[
          { label: 'Home', to: paths.overview },
          { label: 'Content & Rules', to: paths.contentRules },
          { label: 'Question Bank' },
        ]}
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add question
            </button>
          )
        }
      />
      <div className="row g-4">
        <div className="col-12">
          <SectionCard
            title="Questions"
            headerActions={
              <div>
                <label htmlFor={searchId} className="visually-hidden">
                  Search questions
                </label>
                <input
                  id={searchId}
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Search by question or key"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            }
          >
            {questions.isLoading ? (
              <LoadingPlaceholder label="Loading questions" lines={6} />
            ) : questions.error ? (
              <ErrorState error={questions.error} onRetry={() => void questions.refetch()} />
            ) : rows.length === 0 ? (
              <EmptyState title="No questions match" icon="bi-question-square" />
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <caption className="visually-hidden">Question bank</caption>
                  <thead>
                    <tr>
                      <th scope="col">Question</th>
                      <th scope="col">Answer type</th>
                      <th scope="col">Choices</th>
                      <th scope="col">Used in</th>
                      <th scope="col" className="text-end">
                        Answers
                      </th>
                      <th scope="col">Sent to colleges</th>
                      <th scope="col">Status</th>
                      <th scope="col">
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => {
                      const editable = canEdit && !item.boundField;
                      return (
                        <tr key={item.id}>
                          <td>
                            <span className="d-block">{item.label}</span>
                            <span className="d-block small text-secondary">
                              <span className="font-monospace">{item.questionKey}</span>
                              {item.boundField && ' · from the student record'}
                            </span>
                          </td>
                          <td>{fieldTypeLabels[item.fieldType]}</td>
                          <td>{categoryName(item.choiceCategory)}</td>
                          <td className="small">
                            {item.usedInSections.length === 0 ? (
                              <span className="text-secondary">Not used</span>
                            ) : (
                              item.usedInSections.map((use) => use.sectionKey).join(', ')
                            )}
                          </td>
                          <td className="text-end tabular-nums">{item.answerCount}</td>
                          <td>{item.includeInDelivery ? 'Yes' : 'DHE only'}</td>
                          <td>
                            <StatusBadge status={item.isActive ? 'Active' : 'Inactive'} />
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              aria-label={`${editable ? 'Edit' : 'View'} ${item.questionKey}`}
                              onClick={() => setEditing(item)}
                            >
                              {editable ? 'Edit' : 'View'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
      {editing && (
        <QuestionEditOffcanvas
          key={editing === 'new' ? 'new' : editing.id}
          question={editing === 'new' ? null : editing}
          canEdit={canEdit}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
