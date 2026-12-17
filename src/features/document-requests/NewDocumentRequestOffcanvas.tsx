import { zodResolver } from '@hookform/resolvers/zod';
import { type ConsoleDocumentRequestDetailDto, DateField, EditOffcanvas, FormAlert, TextAreaField, TextField, useErrorMessage } from '@mmf/shared';
import { Controller, useForm } from 'react-hook-form';
import { useCreateDocumentRequestMutation } from '@/api/documentRequestsApi';
import { INSTRUCTIONS_MAX, type NewRequestForm, newRequestSchema, studentRequestSchema, TITLE_MAX, toCreateRequest } from './documentRequests';
import { StudentPicker } from './StudentPicker';

const FORM_ID = 'new-document-request-form';

export interface NewDocumentRequestOffcanvasProps {
  /** The college's short name for a college user, who picks from the students who claimed a spot there; null for DHE staff, who pick from all. */
  college: string | null;
  /** Set from Student 360, a claim or a delivery: the student is known, so there is nobody to pick. */
  student?: { id: string; name: string };
  onCreated: (request: ConsoleDocumentRequestDetailDto) => void;
  onClose: () => void;
}

/** Ask a student for a document, picking the student from a list. The student sees it in their checklist and Documents, and gets a notice. */
export function NewDocumentRequestOffcanvas({ college, student, onCreated, onClose }: NewDocumentRequestOffcanvasProps) {
  const [create, created] = useCreateDocumentRequestMutation();
  const messageFor = useErrorMessage();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<NewRequestForm>({
    resolver: zodResolver(student ? studentRequestSchema : newRequestSchema),
    defaultValues: { studentId: '', title: '', instructions: '', dueDate: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    const response = await create(toCreateRequest(values, student?.id));
    if (response.data) onCreated(response.data);
  });

  return (
    <EditOffcanvas
      open
      title="New document request"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={created.isLoading} aria-busy={created.isLoading}>
            Send request
          </button>
        </>
      }
    >
      <FormAlert message={created.error ? messageFor(created.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        {student ? (
          <p className="fw-semibold">For {student.name}</p>
        ) : (
          <Controller
            control={control}
            name="studentId"
            render={({ field }) => (
              <StudentPicker value={field.value} onChange={field.onChange} error={errors.studentId?.message} college={college} />
            )}
          />
        )}
        <TextField
          label="Document"
          maxLength={TITLE_MAX}
          placeholder="Final high school transcript"
          error={errors.title?.message}
          {...register('title')}
        />
        <TextAreaField
          label="What to send (optional)"
          rows={3}
          maxLength={INSTRUCTIONS_MAX}
          error={errors.instructions?.message}
          {...register('instructions')}
        />
        <Controller
          control={control}
          name="dueDate"
          render={({ field }) => (
            <DateField label="Needed by (optional)" value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.dueDate?.message} />
          )}
        />
      </form>
    </EditOffcanvas>
  );
}
