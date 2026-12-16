import { zodResolver } from '@hookform/resolvers/zod';
import {
  EmptyState,
  FormAlert,
  type ProfileQuestionAdminDto,
  type ProfileSectionAdminDto,
  type ProfileSectionQuestionDto,
  ReasonField,
  SectionCard,
  ToneBadge,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useUpdateProfileSectionMutation } from '@/api/profileTemplatesApi';
import { fieldTypeLabels } from './labels';
import { earlierQuestionFacts, systemFacts } from './ruleFacts';
import { RuleOffcanvas } from './RuleOffcanvas';
import { type ReasonForm, reasonFormSchema } from './schemas';
import { QuestionEditOffcanvas } from './QuestionEditOffcanvas';
import { move } from './templateBody';

export interface SectionPanelProps {
  section: ProfileSectionAdminDto;
  /** The questions the section places (or more). */
  questions: ProfileQuestionAdminDto[];
  /** The form's sections in order, for what a rule may check: the template's, or the section alone in the library. */
  formSections: ProfileSectionAdminDto[];
  /** The template being built, left out of the "shared with" warning; null in the library. */
  templateId: string | null;
  /** Claim questions templates may check facts about the claim. */
  claimQuestions: boolean;
  editable: boolean;
  onEdit: () => void;
  onAddSubSection: (() => void) | null;
  onAddQuestion: () => void;
}

const ordered = (placements: ProfileSectionQuestionDto[]) =>
  placements.filter((placement) => placement.isActive).sort((a, b) => a.sortOrder - b.sortOrder);

/**
 * The selected section's questions in order. On a draft, administrators edit a question (wording, answer type,
 * choices and settings, in the question bank), reorder them, set Required and remove them, then save the section with
 * a reason (sections are shared, so the change is audited).
 */
export function SectionPanel({
  section,
  questions: allQuestions,
  formSections,
  templateId,
  claimQuestions,
  editable,
  onEdit,
  onAddSubSection,
  onAddQuestion,
}: SectionPanelProps) {
  const [pending, setPending] = useState<ProfileSectionQuestionDto[] | null>(null);
  /** The rules being edited: a question's id, or 'section' for the section's own show rule. */
  const [rulesFor, setRulesFor] = useState<string | null>(null);
  /** The question being edited in the question bank, from this section. */
  const [editing, setEditing] = useState<ProfileQuestionAdminDto | null>(null);
  const lookups = useLookupsQuery();
  const [updateSection, saved] = useUpdateProfileSectionMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: '' } });

  const questions = new Map<string, ProfileQuestionAdminDto>(allQuestions.map((item) => [item.id, item]));
  const placements = pending ?? ordered(section.questions);
  const sharedWith = section.usedInTemplates.filter((use) => use.id !== templateId);
  const ruleFacts = (questionId: string | null) => [
    ...earlierQuestionFacts(formSections, allQuestions, lookups.data, { sectionId: section.id, questionId }),
    ...systemFacts(lookups.data, claimQuestions),
  ];

  const change = (next: ProfileSectionQuestionDto[]) =>
    setPending(next.map((placement, index) => ({ ...placement, sortOrder: index + 1 })));

  const discard = () => {
    setPending(null);
    reset();
  };

  const onSave = handleSubmit(async ({ reason }) => {
    if (!pending) return;
    const { id, subSectionIds: _sub, usedInTemplates: _used, ...item } = section;
    const removed = section.questions.filter(
      (placement) => !pending.some((kept) => kept.questionId === placement.questionId),
    );
    // A removed placement that was already off stays off; the rest are dropped from the section.
    const response = await updateSection({
      id,
      body: {
        item: { ...item, questions: [...pending, ...removed.filter((placement) => !placement.isActive)] },
        reason,
      },
    });
    if (!('error' in response)) discard();
  });

  return (
    <SectionCard
      title={section.title}
      description={
        <>
          <span className="font-monospace small">{section.sectionKey}</span>
          {section.description && <span className="d-block">{section.description}</span>}
        </>
      }
      headerActions={
        editable && (
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-primary btn-sm" onClick={onEdit}>
              Edit section
            </button>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => setRulesFor('section')}
              disabled={!!pending}
            >
              Section rule
            </button>
            {onAddSubSection && (
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={onAddSubSection}>
                Add sub-section
              </button>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddQuestion} disabled={!!pending}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Add question
            </button>
          </div>
        )
      }
    >
      <div className="d-flex flex-wrap gap-2 mb-3">
        {section.parentSectionId && <ToneBadge tone="secondary" label="Sub-section" />}
        {section.isRepeatable && (
          <ToneBadge
            tone="info"
            label={`Repeats: ${String(section.minEntries ?? 1)} to ${String(section.maxEntries ?? 20)} entries`}
          />
        )}
        {section.rules?.showWhen && <ToneBadge tone="warning" label="Shown only when a rule is met" />}
      </div>
      {editable && sharedWith.length > 0 && (
        <p className="alert alert-warning small">
          Shared section: changes also show in{' '}
          {sharedWith.map((use) => `${use.code} v${String(use.version)} (${use.status.toLowerCase()})`).join(', ')}.
        </p>
      )}

      {placements.length === 0 ? (
        <EmptyState
          title="No questions in this section"
          description={editable ? 'Add a question from the question bank or a new one.' : undefined}
          icon="bi-question-square"
        />
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <caption className="visually-hidden">Questions in {section.title}, in order</caption>
            <thead>
              <tr>
                <th scope="col" className="tabular-nums">
                  #
                </th>
                <th scope="col">Question</th>
                <th scope="col">Answer type</th>
                <th scope="col">Required</th>
                {editable && (
                  <th scope="col" className="text-end">
                    <span className="visually-hidden">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {placements.map((placement, index) => {
                const item = questions.get(placement.questionId);
                const label = item?.label ?? 'Unknown question';
                return (
                  <tr key={placement.questionId}>
                    <td className="tabular-nums">{index + 1}</td>
                    <td>
                      <span className="d-block">{label}</span>
                      <span className="d-block small text-secondary">
                        <span className="font-monospace">{item?.questionKey}</span>
                        {item?.boundField && ' · from the student record'}
                        {item && !item.includeInDelivery && ' · DHE only'}
                        {placement.rules && ' · has a rule'}
                      </span>
                    </td>
                    <td>{item ? fieldTypeLabels[item.fieldType] : ''}</td>
                    <td>
                      {editable ? (
                        <input
                          type="checkbox"
                          className="form-check-input"
                          aria-label={`${label} is required`}
                          checked={placement.isRequired}
                          disabled={item?.fieldType === 'Content'}
                          onChange={(event) =>
                            change(
                              placements.map((other) =>
                                other === placement ? { ...other, isRequired: event.target.checked } : other,
                              ),
                            )
                          }
                        />
                      ) : placement.isRequired ? (
                        'Yes'
                      ) : (
                        'No'
                      )}
                    </td>
                    {editable && (
                      <td className="text-end text-nowrap">
                        {item && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm"
                            aria-label={`Edit ${label}`}
                            disabled={!!pending}
                            onClick={() => setEditing(item)}
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-link btn-sm"
                          aria-label={`Rules for ${label}`}
                          disabled={!!pending}
                          onClick={() => setRulesFor(placement.questionId)}
                        >
                          Rules
                        </button>
                        <button
                          type="button"
                          className="btn btn-link btn-sm mmf-icon-button"
                          aria-label={`Move ${label} up`}
                          disabled={index === 0}
                          onClick={() => change(move(placements, index, -1))}
                        >
                          <i className="bi bi-arrow-up" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-link btn-sm mmf-icon-button"
                          aria-label={`Move ${label} down`}
                          disabled={index === placements.length - 1}
                          onClick={() => change(move(placements, index, 1))}
                        >
                          <i className="bi bi-arrow-down" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-link btn-sm text-danger mmf-icon-button"
                          aria-label={`Remove ${label} from this section`}
                          onClick={() => change(placements.filter((other) => other !== placement))}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pending && (
        <form
          className="border-top mt-3 pt-3"
          noValidate
          aria-label="Save question changes"
          onSubmit={(event) => void onSave(event)}
        >
          <FormAlert message={saved.error ? messageFor(saved.error) : undefined} />
          <ReasonField rows={2} error={errors.reason?.message} {...register('reason')} />
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={discard}>
              Discard changes
            </button>
            <button type="submit" className="btn btn-primary" disabled={saved.isLoading} aria-busy={saved.isLoading}>
              Save questions
            </button>
          </div>
        </form>
      )}
      {editing && <QuestionEditOffcanvas question={editing} canEdit onClose={() => setEditing(null)} />}
      {rulesFor && (
        <RuleOffcanvas
          section={section}
          questionId={rulesFor === 'section' ? null : rulesFor}
          facts={ruleFacts(rulesFor === 'section' ? null : rulesFor)}
          targetLabel={rulesFor === 'section' ? section.title : (questions.get(rulesFor)?.label ?? 'this question')}
          onClose={() => setRulesFor(null)}
        />
      )}
    </SectionCard>
  );
}
