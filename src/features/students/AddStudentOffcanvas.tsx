import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  DateField,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  SelectField,
  TextField,
  US_STATES,
  useErrorMessage,
} from '@mmf/shared';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useHighSchoolsQuery } from '@/api/referenceApi';
import { useCreateStudentMutation } from '@/api/studentsApi';
import { EMAIL_MAX, PHONE_MAX } from '@/features/auth/schemas';
import {
  ADDRESS_MAX,
  CITY_MAX,
  NAME_MAX,
  SASID_LENGTH,
  SUFFIX_MAX,
  type AddStudentForm,
  addStudentDefaults,
  addStudentSchema,
  toCreateStudentRequest,
} from './addStudent';
import { PREFERRED_NAME_MAX } from './student360';

const FORM_ID = 'add-student-form';
const LANGUAGE_CATEGORY = 'Language';
const FORM_FIELDS = new Set<string>(Object.keys(addStudentDefaults));
const STATE_OPTIONS = US_STATES.map((code) => ({ value: code, label: code }));

export interface AddStudentOffcanvasProps {
  /** Called with the new student's id once the record is saved. */
  onCreated: (studentId: string) => void;
  onClose: () => void;
}

/** Add Student: a new DESE student record, with the reason the audit log keeps. The student links to it later through an invitation. */
export function AddStudentOffcanvas({ onCreated, onClose }: AddStudentOffcanvasProps) {
  const messageFor = useErrorMessage();
  const lookups = useLookupsQuery();
  const schools = useHighSchoolsQuery();
  const [create, created] = useCreateStudentMutation();
  const languages = lookups.data?.choiceCategories.find((category) => category.code === LANGUAGE_CATEGORY)?.choices ?? [];
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AddStudentForm>({ resolver: zodResolver(addStudentSchema), defaultValues: addStudentDefaults });

  const onSubmit = handleSubmit(async (values) => {
    const response = await create(toCreateStudentRequest(values));
    if (!('error' in response)) {
      onCreated(response.data.id);
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<AddStudentForm>, { message: messages[0] });
    }
  });

  return (
    <EditOffcanvas
      open
      title="Add Student"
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
            disabled={created.isLoading}
            aria-busy={created.isLoading}
          >
            Add student
          </button>
        </>
      }
    >
      <p>
        Adds the record the student will link to. Give the SASID and school the way the DESE file has them. The student
        can then be sent a link invitation.
      </p>
      <FormAlert message={created.error ? messageFor(created.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="SASID"
          hint={`${String(SASID_LENGTH)} digits.`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={SASID_LENGTH}
          error={errors.sasid?.message}
          {...register('sasid')}
        />
        <TextField label="First name" autoComplete="off" maxLength={NAME_MAX} error={errors.firstName?.message} {...register('firstName')} />
        <TextField label="Middle name" autoComplete="off" maxLength={NAME_MAX} error={errors.middleName?.message} {...register('middleName')} />
        <TextField label="Last name" autoComplete="off" maxLength={NAME_MAX} error={errors.lastName?.message} {...register('lastName')} />
        <TextField label="Suffix" autoComplete="off" maxLength={SUFFIX_MAX} error={errors.suffix?.message} {...register('suffix')} />
        <TextField
          label="Preferred name"
          hint="Leave blank to use the legal first name."
          autoComplete="off"
          maxLength={PREFERRED_NAME_MAX}
          error={errors.preferredName?.message}
          {...register('preferredName')}
        />
        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field }) => (
            <DateField
              label="Date of birth"
              autoComplete="off"
              error={errors.dateOfBirth?.message}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        <SelectField
          label="High school"
          placeholder={schools.isLoading ? 'Loading schools' : 'Choose a high school'}
          options={(schools.data ?? []).map((school) => ({
            value: school.deseOrgCode,
            label: `${school.name} (${school.district})`,
          }))}
          error={errors.highSchoolCode?.message}
          {...register('highSchoolCode')}
        />
        <TextField
          label="Graduation year"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          error={errors.graduationYear?.message}
          {...register('graduationYear')}
        />
        <TextField label="Address line 1" autoComplete="off" maxLength={ADDRESS_MAX} error={errors.addressLine1?.message} {...register('addressLine1')} />
        <TextField label="Address line 2" autoComplete="off" maxLength={ADDRESS_MAX} error={errors.addressLine2?.message} {...register('addressLine2')} />
        <TextField label="City" autoComplete="off" maxLength={CITY_MAX} error={errors.city?.message} {...register('city')} />
        <SelectField label="State" options={STATE_OPTIONS} error={errors.state?.message} {...register('state')} />
        <TextField
          label="Postal code"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          error={errors.postalCode?.message}
          {...register('postalCode')}
        />
        <TextField label="Email" type="email" autoComplete="off" maxLength={EMAIL_MAX} error={errors.email?.message} {...register('email')} />
        <TextField label="Mobile phone" type="tel" autoComplete="off" maxLength={PHONE_MAX} error={errors.mobilePhone?.message} {...register('mobilePhone')} />
        <SelectField
          label="Preferred language"
          options={languages.map((language) => ({ value: language.code, label: language.label }))}
          error={errors.preferredLanguage?.message}
          {...register('preferredLanguage')}
        />
        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
