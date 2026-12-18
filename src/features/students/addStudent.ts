import { type CreateStudentRequest, US_STATES, isIsoDate, reasonSchema } from '@mmf/shared';
import { z } from 'zod';
import { EMAIL_MAX, PHONE_MAX, PHONE_PATTERN } from '@/features/auth/schemas';
import { PREFERRED_NAME_MAX } from './student360';

/** The limits the API checks (StudentManageLimits). */
export const SASID_LENGTH = 10;
export const NAME_MAX = 60;
export const SUFFIX_MAX = 10;
export const ADDRESS_MAX = 120;
export const CITY_MAX = 80;
const FIRST_GRADUATION_YEAR = 2000;
const LAST_GRADUATION_YEAR = 2100;
const FIRST_BIRTH_YEAR = 1980;
const POSTAL_CODE = /^[0-9]{5}(-[0-9]{4})?$/;

const tooLong = (max: number) => `Use ${String(max)} characters or fewer.`;
/** Optional text of at most `max` characters. */
export const text = (max: number) => z.string().trim().max(max, tooLong(max));
const required = (label: string, max: number) => text(max).min(1, `Enter the ${label}.`);

/**
 * The school record fields Add Student and Edit record share, as the API checks them (StudentRecordRules). Numbers stay
 * text until the form is turned into a request.
 */
export const recordFields = {
  firstName: required('first name', NAME_MAX),
  middleName: text(NAME_MAX),
  lastName: required('last name', NAME_MAX),
  suffix: text(SUFFIX_MAX),
  dateOfBirth: z
    .string()
    .min(1, 'Enter the date of birth.')
    .refine(isIsoDate, 'Enter a date like 05/14/2009.')
    .refine(
      (value) => !isIsoDate(value) || (value <= todayIso() && Number(value.slice(0, 4)) >= FIRST_BIRTH_YEAR),
      'The date of birth is not valid.',
    ),
  highSchoolCode: z.string().min(1, 'Choose the high school.'),
  graduationYear: z
    .string()
    .trim()
    .refine(
      (value) => /^\d{4}$/.test(value) && Number(value) >= FIRST_GRADUATION_YEAR && Number(value) <= LAST_GRADUATION_YEAR,
      'Enter a four-digit year such as 2027.',
    ),
  addressLine1: required('address', ADDRESS_MAX),
  addressLine2: text(ADDRESS_MAX),
  city: required('city', CITY_MAX),
  state: z.string().refine((value) => (US_STATES as readonly string[]).includes(value), 'Choose the state.'),
  postalCode: z.string().trim().regex(POSTAL_CODE, 'Enter a 5-digit ZIP code, such as 02108.'),
};

/** The Add Student form, as the API checks it. Numbers stay text until `toCreateStudentRequest`. */
export const addStudentSchema = z.object({
  sasid: z
    .string()
    .trim()
    .regex(new RegExp(`^[0-9]{${String(SASID_LENGTH)}}$`), `The SASID is ${String(SASID_LENGTH)} digits.`),
  ...recordFields,
  preferredName: text(PREFERRED_NAME_MAX),
  email: text(EMAIL_MAX).refine((value) => value === '' || z.email().safeParse(value).success, 'Enter an email like name@example.org.'),
  mobilePhone: text(PHONE_MAX).refine((value) => value === '' || PHONE_PATTERN.test(value), 'Enter a phone number like 617-555-0100.'),
  preferredLanguage: z.string(),
  reason: reasonSchema,
});
export type AddStudentForm = z.infer<typeof addStudentSchema>;

export const addStudentDefaults: AddStudentForm = {
  sasid: '',
  firstName: '',
  middleName: '',
  lastName: '',
  suffix: '',
  preferredName: '',
  dateOfBirth: '',
  highSchoolCode: '',
  graduationYear: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: 'MA',
  postalCode: '',
  email: '',
  mobilePhone: '',
  preferredLanguage: 'en',
  reason: '',
};

/** Today as yyyy-mm-dd in the browser's calendar. */
function todayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Blank optional text is sent as null; anything else trimmed. */
export const optional = (value: string): string | null => (value.trim() === '' ? null : value.trim());

/** Blank optional text is sent as null. */
export function toCreateStudentRequest(form: AddStudentForm): CreateStudentRequest {
  return {
    sasid: form.sasid.trim(),
    firstName: form.firstName.trim(),
    middleName: optional(form.middleName),
    lastName: form.lastName.trim(),
    suffix: optional(form.suffix),
    preferredName: optional(form.preferredName),
    dateOfBirth: form.dateOfBirth,
    highSchoolCode: form.highSchoolCode,
    graduationYear: Number(form.graduationYear),
    addressLine1: form.addressLine1.trim(),
    addressLine2: optional(form.addressLine2),
    city: form.city.trim(),
    state: form.state,
    postalCode: form.postalCode.trim(),
    email: optional(form.email),
    mobilePhone: optional(form.mobilePhone),
    preferredLanguage: optional(form.preferredLanguage),
    reason: form.reason.trim(),
  };
}
