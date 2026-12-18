import { type StudentProfileTabDto, type UpdateStudentRecordRequest, reasonSchema } from '@mmf/shared';
import { z } from 'zod';
import { optional, recordFields, text } from './addStudent';

/** The middle school column limit (StudentManageLimits.MiddleSchool). */
export const MIDDLE_SCHOOL_MAX = 150;

/** Edit record on Student 360, as the API checks it (the same record rules as Add Student, plus the middle school). */
export const editRecordSchema = z.object({
  ...recordFields,
  middleSchoolName: text(MIDDLE_SCHOOL_MAX),
  reason: reasonSchema,
});
export type EditRecordForm = z.infer<typeof editRecordSchema>;

/** The form filled with the record as it is now; the reason starts empty. */
export function editRecordValues({ record, dese }: Pick<StudentProfileTabDto, 'record' | 'dese'>): EditRecordForm {
  return {
    firstName: record.firstName,
    middleName: record.middleName ?? '',
    lastName: record.lastName,
    suffix: record.suffix ?? '',
    dateOfBirth: record.dateOfBirth,
    highSchoolCode: record.highSchoolCode,
    graduationYear: String(record.graduationYear),
    middleSchoolName: dese.middleSchoolName ?? '',
    addressLine1: dese.addressLine1,
    addressLine2: dese.addressLine2 ?? '',
    city: dese.city,
    state: dese.state,
    postalCode: dese.postalCode,
    reason: '',
  };
}

/** Blank optional text is sent as null. */
export function toUpdateRecordRequest(form: EditRecordForm): UpdateStudentRecordRequest {
  return {
    firstName: form.firstName.trim(),
    middleName: optional(form.middleName),
    lastName: form.lastName.trim(),
    suffix: optional(form.suffix),
    dateOfBirth: form.dateOfBirth,
    highSchoolCode: form.highSchoolCode,
    graduationYear: Number(form.graduationYear),
    middleSchoolName: optional(form.middleSchoolName),
    addressLine1: form.addressLine1.trim(),
    addressLine2: optional(form.addressLine2),
    city: form.city.trim(),
    state: form.state,
    postalCode: form.postalCode.trim(),
    reason: form.reason.trim(),
  };
}
