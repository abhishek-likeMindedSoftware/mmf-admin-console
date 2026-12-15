import { zodResolver } from '@hookform/resolvers/zod';
import { EditOffcanvas, FormAlert, type ProfileQuestionAdminDto, ReasonField, useErrorMessage } from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { useCreateProfileQuestionMutation, useUpdateProfileQuestionMutation } from '@/api/profileTemplatesApi';
import { QuestionFields } from './QuestionFields';
import { showConfigErrors } from './questionConfig';
import { questionDefaults, questionItemFrom } from './questionForm';
import type { QuestionForm } from './schemas';
import { useQuestionSchema } from './useQuestionSchema';

const FORM_ID = 'bank-question-form';

export interface QuestionEditOffcanvasProps {
  /** The question to edit or view; null adds one to the bank. */
  question: ProfileQuestionAdminDto | null;
  canEdit: boolean;
  onClose: () => void;
}

/** Add or edit a question in the Question Bank. Wording changes show in every template that places it. */
export function QuestionEditOffcanvas({ question, canEdit, onClose }: QuestionEditOffcanvasProps) {
  const [createQuestion, created] = useCreateProfileQuestionMutation();
  const [updateQuestion, updated] = useUpdateProfileQuestionMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error;
  const busy = created.isLoading || updated.isLoading;
  const questionSchema = useQuestionSchema();
  const form = useForm<QuestionForm>({
    resolver: zodResolver(questionSchema),
    defaultValues: questionDefaults(question),
  });
  const readOnly = !canEdit || !!question?.boundField;

  const onSubmit = form.handleSubmit(async (values) => {
    const body = { item: questionItemFrom(values), reason: values.reason };
    const response = question ? await updateQuestion({ id: question.id, body }) : await createQuestion(body);
    if ('error' in response) showConfigErrors(form, response.error);
    else onClose();
  });

  const title = question ? (readOnly ? question.label : `Edit ${question.questionKey}`) : 'Add question';

  return (
    <EditOffcanvas
      open
      title={title}
      onClose={onClose}
      width={640}
      footer={
        readOnly ? (
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
              {question ? 'Save question' : 'Add question'}
            </button>
          </>
        )
      }
    >
      {question?.boundField && (
        <p className="alert alert-info">
          This question shows the student record field {question.boundField}. Its wording and rules come from Field
          Policies.
        </p>
      )}
      {question && question.answerCount > 0 && (
        <p className="alert alert-warning">
          {question.answerCount} people have answered this question, so its key, answer type and choices are locked.
        </p>
      )}
      {question && question.usedInSections.length > 0 && (
        <p className="text-secondary">Used in: {question.usedInSections.map((use) => use.sectionKey).join(', ')}.</p>
      )}
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <fieldset disabled={readOnly}>
          <QuestionFields
            form={form}
            lockedCore={!!question && question.answerCount > 0}
            editing={!!question}
            showActive={!!question}
          />
          {!readOnly && <ReasonField error={form.formState.errors.reason?.message} {...form.register('reason')} />}
        </fieldset>
      </form>
    </EditOffcanvas>
  );
}
