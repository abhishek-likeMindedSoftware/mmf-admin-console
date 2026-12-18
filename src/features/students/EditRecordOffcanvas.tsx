import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  BusyIndicator,
  DateField,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  SelectField,
  type StudentProfileTabDto,
  TextField,
  US_STATES,
  useErrorMessage,
} from '@mmf/shared';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { useHighSchoolsQuery } from '@/api/referenceApi';
import { useUpdateStudentRecordMutation } from '@/api/studentsApi';
import { ADDRESS_MAX, CITY_MAX, NAME_MAX, SUFFIX_MAX } from './addStudent';
import { type EditRecordForm, MIDDLE_SCHOOL_MAX, editRecordSchema, editRecordValues, toUpdateRecordRequest } from './editRecord';

const FORM_ID = 'edit-student-record-form';
const STATE_OPTIONS = US_STATES.map((code) => ({ value: code, label: code }));

export interface EditRecordOffcanvasProps {
  studentId: string;
  studentName: string;
  profile: Pick<StudentProfileTabDto, 'record' | 'dese'>;
  /** The student's school as the header shows it, listed even when it is no longer active. */
  currentSchool: { name: string; district: string };
  onClose: () => void;
}

/**
 * Edit record on Student 360: the names, date of birth, high school, graduation year, middle school and home address, with
 * the reason the audit log keeps. The SASID is not changed here.
 */
export function EditRecordOffcanvas({ studentId, studentName, profile, currentSchool, onClose }: EditRecordOffcanvasProps) {
  const messageFor = useErrorMessage();
  const schools = useHighSchoolsQuery();
  const [save, saved] = useUpdateStudentRecordMutation();
  const defaultValues = editRecordValues(profile);
  const formFields = new Set<string>(Object.keys(defaultValues));
  const schoolOptions = (schools.data ?? []).map((school) => ({
    value: school.deseOrgCode,
    label: `${school.name} (${school.district})`,
  }));
  // The pick list holds active schools only; the student's own school stays selectable if it was made inactive.
  if (schools.data && !schoolOptions.some((option) => option.value === profile.record.highSchoolCode)) {
    schoolOptions.unshift({
      value: profile.record.highSchoolCode,
      label: `${currentSchool.name} (${currentSchool.district})`,
    });
  }
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditRecordForm>({ resolver: zodResolver(editRecordSchema), defaultValues });

  const onSubmit = handleSubmit(async (values) => {
    const response = await save({ id: studentId, body: toUpdateRecordRequest(values) });
    if (!('error' in response)) {
      onClose();
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (formFields.has(name) && messages[0]) setError(name as FieldPath<EditRecordForm>, { message: messages[0] });
    }
  });

  return (
    <EditOffcanvas
      open
      title={`Edit record for ${studentName}`}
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
            disabled={saved.isLoading || schools.isLoading}
            aria-busy={saved.isLoading}
          >
            Save
          </button>
        </>
      }
    >
      <p>
        Changes the school record DHE holds for this student. The identity questions are answered from the date of birth,
        schools and address, so check the change before you save.
      </p>
      <FormAlert message={saved.error ? messageFor(saved.error) : undefined} />
      {/* The school list is in before the form mounts, so the select starts on the student's school. */}
      {schools.isLoading ? (
        <BusyIndicator label="Loading schools" />
      ) : (
        <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
          <TextField label="First name" autoComplete="off" maxLength={NAME_MAX} error={errors.firstName?.message} {...register('firstName')} />
          <TextField label="Middle name" autoComplete="off" maxLength={NAME_MAX} error={errors.middleName?.message} {...register('middleName')} />
          <TextField label="Last name" autoComplete="off" maxLength={NAME_MAX} error={errors.lastName?.message} {...register('lastName')} />
          <TextField label="Suffix" autoComplete="off" maxLength={SUFFIX_MAX} error={errors.suffix?.message} {...register('suffix')} />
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
            options={schoolOptions}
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
          <TextField
            label="Middle school"
            hint="Used only for the identity questions. Students never see it."
            autoComplete="off"
            maxLength={MIDDLE_SCHOOL_MAX}
            error={errors.middleSchoolName?.message}
            {...register('middleSchoolName')}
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
          <ReasonField error={errors.reason?.message} {...register('reason')} />
        </form>
      )}
    </EditOffcanvas>
  );
}
