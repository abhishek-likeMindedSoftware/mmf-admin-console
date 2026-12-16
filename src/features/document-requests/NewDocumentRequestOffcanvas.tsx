import { zodResolver } from '@hookform/resolvers/zod';
import { type ConsoleDocumentRequestDetailDto, DateField, EditOffcanvas, FormAlert, TextAreaField, TextField, useErrorMessage } from '@mmf/shared';
import { Controller, useForm } from 'react-hook-form';
import { useCreateDocumentRequestMutation } from '@/api/documentRequestsApi';
import { INSTRUCTIONS_MAX, type NewRequestForm, newRequestSchema, studentRequestSchema, TITLE_MAX, toCreateRequest } from './documentRequests';

const FORM_ID = 'new-document-request-form';

export interface NewDocumentRequestOffcanvasProps {
  /** A college user may only ask students who have an offer from their college. */
  college: string | null;
  /** Set from Student 360: the student is known, so there is no SASID to enter. */
  student?: { id: string; name: string };
  onCreated: (request: ConsoleDocumentRequestDetailDto) => void;
  onClose: () => void;
}

/** Ask a student for a document. The student sees it in their checklist and Documents, and gets a notice. */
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
    defaultValues: { sasid: '', title: '', instructions: '', dueDate: '' },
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
          <TextField
            label="Student's SASID"
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            hint={college ? `A student with an offer from ${college}.` : undefined}
            error={errors.sasid?.message}
            {...register('sasid')}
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
