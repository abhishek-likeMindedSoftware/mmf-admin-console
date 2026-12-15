import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  SelectField,
  type StudentContactDto,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { type FieldPath, useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useUpdateStudentContactMutation } from '@/api/studentsApi';
import { EMAIL_MAX, PHONE_MAX } from '@/features/auth/schemas';
import {
  type ContactForm,
  PREFERRED_NAME_MAX,
  contactFormValues,
  contactSchema,
  toContactRequest,
} from './student360';

const FORM_ID = 'edit-student-contact-form';
const LANGUAGE_CATEGORY = 'Language';
const FORM_FIELDS = new Set<string>(['preferredName', 'email', 'mobilePhone', 'smsOptIn', 'preferredLanguage', 'reason']);

export interface EditContactOffcanvasProps {
  studentId: string;
  studentName: string;
  contact: StudentContactDto;
  onClose: () => void;
}

/** Edit contact on Student 360: the contact fields and the reason the audit log keeps. */
export function EditContactOffcanvas({ studentId, studentName, contact, onClose }: EditContactOffcanvasProps) {
  const messageFor = useErrorMessage();
  const lookups = useLookupsQuery();
  const [save, saved] = useUpdateStudentContactMutation();
  const languages = lookups.data?.choiceCategories.find((category) => category.code === LANGUAGE_CATEGORY)?.choices ?? [];
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema), defaultValues: contactFormValues(contact) });

  const onSubmit = handleSubmit(async (values) => {
    const response = await save({ id: studentId, body: toContactRequest(values) });
    if (!('error' in response)) {
      onClose();
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<ContactForm>, { message: messages[0] });
    }
  });

  return (
    <EditOffcanvas
      open
      title={`Edit contact for ${studentName}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={saved.isLoading}
            aria-busy={saved.isLoading}
          >
            Save
          </button>
        </>
      }
    >
      <FormAlert message={saved.error ? messageFor(saved.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Preferred name"
          hint="Leave blank to use the legal first name."
          autoComplete="off"
          maxLength={PREFERRED_NAME_MAX}
          error={errors.preferredName?.message}
          {...register('preferredName')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="off"
          maxLength={EMAIL_MAX}
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Mobile phone"
          type="tel"
          autoComplete="off"
          maxLength={PHONE_MAX}
          error={errors.mobilePhone?.message}
          {...register('mobilePhone')}
        />
        <CheckboxField
          label="Text messages are on"
          hint="Needs a mobile phone. Without one, text messages are turned off."
          {...register('smsOptIn')}
        />
        <SelectField
          label="Preferred language"
          placeholder={lookups.isLoading ? 'Loading languages' : 'Choose a language'}
          options={languages.map((language) => ({ value: language.code, label: language.label }))}
          error={errors.preferredLanguage?.message}
          {...register('preferredLanguage')}
        />
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
