import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckboxField,
  EditOffcanvas,
  FormAlert,
  NOT_ANSWERED_TYPES,
  type ProfileQuestionAdminDto,
  type ProfileSectionAdminDto,
  ReasonField,
  type SaveProfileSectionRequest,
  useErrorMessage,
} from '@mmf/shared';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  useCreateProfileQuestionMutation,
  useProfileQuestionsQuery,
  useUpdateProfileSectionMutation,
} from '@/api/profileTemplatesApi';
import { fieldTypeLabels } from './labels';
import { QuestionFields } from './QuestionFields';
import { showConfigErrors } from './questionConfig';
import { questionDefaults, questionItemFrom } from './questionForm';
import { type QuestionForm, type ReasonForm, reasonFormSchema } from './schemas';
import { useQuestionSchema } from './useQuestionSchema';

const NEW_FORM_ID = 'question-new-form';
const BANK_FORM_ID = 'question-bank-form';

type Mode = 'bank' | 'new';

/** A repeating section holds no record fields and no file uploads (business rules 2.1). */
const fitsSection = (section: ProfileSectionAdminDto) => (question: ProfileQuestionAdminDto) =>
  !section.isRepeatable || (!question.boundField && question.fieldType !== 'File');

/** The section's save request with one more question placed at the end. */
function withQuestion(section: ProfileSectionAdminDto, questionId: string, isRequired: boolean, reason: string) {
  const { id: _id, subSectionIds: _sub, usedInTemplates: _used, ...item } = section;
  const body: SaveProfileSectionRequest = {
    item: {
      ...item,
      questions: [
        ...item.questions,
        { questionId, sortOrder: item.questions.length + 1, isRequired, rules: null, isActive: true },
      ],
    },
    reason,
  };
  return body;
}

export interface QuestionOffcanvasProps {
  section: ProfileSectionAdminDto;
  onClose: () => void;
}

/** Add a question to a section: one from the question bank, or a new one that also joins the bank. */
export function QuestionOffcanvas({ section, onClose }: QuestionOffcanvasProps) {
  const [mode, setMode] = useState<Mode>('bank');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState('');
  const [pickedRequired, setPickedRequired] = useState(false);
  const searchId = useId();
  const bank = useProfileQuestionsQuery();
  const [createQuestion, created] = useCreateProfileQuestionMutation();
  const [updateSection, updated] = useUpdateProfileSectionMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error;
  const busy = created.isLoading || updated.isLoading;

  const placedIds = new Set(section.questions.map((placement) => placement.questionId));
  const term = search.trim().toLowerCase();
  const candidates = (bank.data?.items ?? [])
    .filter((item) => item.isActive && !placedIds.has(item.id) && fitsSection(section)(item))
    .filter((item) => !term || item.label.toLowerCase().includes(term) || item.questionKey.includes(term));

  const bankForm = useForm<ReasonForm>({ resolver: zodResolver(reasonFormSchema), defaultValues: { reason: '' } });
  const questionSchema = useQuestionSchema();
  const newForm = useForm<QuestionForm>({
    resolver: zodResolver(questionSchema),
    defaultValues: questionDefaults(null),
  });

  const place = async (questionId: string, isRequired: boolean, reason: string) => {
    const response = await updateSection({
      id: section.id,
      body: withQuestion(section, questionId, isRequired, reason),
    });
    if (!('error' in response)) onClose();
  };

  const onPick = bankForm.handleSubmit(async ({ reason }) => {
    if (picked) await place(picked, pickedRequired, reason);
  });

  const onCreate = newForm.handleSubmit(async (values) => {
    const response = await createQuestion({ item: questionItemFrom(values), reason: values.reason });
    if ('error' in response) showConfigErrors(newForm, response.error);
    else {
      await place(
        response.data.id,
        NOT_ANSWERED_TYPES.has(values.fieldType) ? false : values.isRequired,
        values.reason,
      );
    }
  });

  return (
    <EditOffcanvas
      open
      title={`Add a question to ${section.title}`}
      onClose={onClose}
      width={640}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={mode === 'bank' ? BANK_FORM_ID : NEW_FORM_ID}
            className="btn btn-primary"
            disabled={busy || (mode === 'bank' && !picked)}
            aria-busy={busy}
          >
            Add question
          </button>
        </>
      }
    >
      <fieldset className="mb-3">
        <legend className="form-label fw-semibold fs-6">Where from</legend>
        <div className="form-check">
          <input
            id="question-mode-bank"
            type="radio"
            className="form-check-input"
            name="question-mode"
            checked={mode === 'bank'}
            onChange={() => setMode('bank')}
          />
          <label htmlFor="question-mode-bank" className="form-check-label">
            A question from the question bank
          </label>
        </div>
        <div className="form-check">
          <input
            id="question-mode-new"
            type="radio"
            className="form-check-input"
            name="question-mode"
            checked={mode === 'new'}
            onChange={() => setMode('new')}
          />
          <label htmlFor="question-mode-new" className="form-check-label">
            A new question
          </label>
        </div>
      </fieldset>
      <FormAlert message={error ? messageFor(error) : undefined} />

      {mode === 'bank' ? (
        <form id={BANK_FORM_ID} noValidate onSubmit={(event) => void onPick(event)}>
          <div className="mb-3">
            <label htmlFor={searchId} className="form-label fw-semibold">
              Search the question bank
            </label>
            <input
              id={searchId}
              type="search"
              className="form-control"
              placeholder="Search by question or key"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <fieldset className="mb-3">
            <legend className="visually-hidden">Question</legend>
            {candidates.length === 0 ? (
              <p className="text-secondary">
                {bank.isLoading ? 'Loading questions.' : 'No questions match. Add a new question instead.'}
              </p>
            ) : (
              <div className="list-group mmf-pick-list">
                {candidates.map((item) => (
                  <div key={item.id} className="list-group-item d-flex gap-2 align-items-start">
                    <input
                      id={`${searchId}-${item.id}`}
                      type="radio"
                      className="form-check-input mt-1 flex-shrink-0"
                      name="bank-question"
                      checked={picked === item.id}
                      aria-describedby={`${searchId}-${item.id}-about`}
                      onChange={() => setPicked(item.id)}
                    />
                    <div>
                      <label htmlFor={`${searchId}-${item.id}`} className="d-block">
                        {item.label}
                      </label>
                      <span id={`${searchId}-${item.id}-about`} className="d-block small text-secondary">
                        <span className="font-monospace">{item.questionKey}</span> · {fieldTypeLabels[item.fieldType]}
                        {item.boundField && ' · from the student record'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </fieldset>
          <CheckboxField
            label="Required in this section"
            checked={pickedRequired}
            onChange={(event) => setPickedRequired(event.target.checked)}
          />
          <ReasonField error={bankForm.formState.errors.reason?.message} {...bankForm.register('reason')} />
        </form>
      ) : (
        <form id={NEW_FORM_ID} noValidate onSubmit={(event) => void onCreate(event)}>
          <QuestionFields
            form={newForm}
            lockedCore={false}
            editing={false}
            repeatable={section.isRepeatable}
            showRequired
          />
          <ReasonField error={newForm.formState.errors.reason?.message} {...newForm.register('reason')} />
        </form>
      )}
    </EditOffcanvas>
  );
}
