import { type CreateOfferRequest, reasonSchema } from '@mmf/shared';
import { z } from 'zod';

/** The limits the API checks (ManualOfferLimits). */
export const MAX_AMOUNT = 1_000_000;
export const NOTE_MAX = 500;
export const GRANT_NAME_MAX = 100;

const amountMessage = `Enter whole dollars from 0 to ${MAX_AMOUNT.toLocaleString('en-US')}.`;
const isAmount = (value: string) => /^\d{1,7}$/.test(value) && Number(value) <= MAX_AMOUNT;

/** A whole-dollar amount that must be given. */
const requiredAmount = z.string().trim().refine(isAmount, amountMessage);
/** A whole-dollar amount that may be left empty. */
const optionalAmount = z.string().trim().refine((value) => value === '' || isAmount(value), amountMessage);

/** The Add Offer form, as the API checks it. Amounts stay text until `toCreateOfferRequest`. */
export const addOfferSchema = z
  .object({
    studentId: z.string().min(1, 'Choose the student.'),
    institutionCode: z.string().min(1, 'Choose the college.'),
    programCode: z.string(),
    termCode: z.string().min(1, 'Choose the term.'),
    offerType: z.enum(['DirectAdmission', 'AdditionalStepRequired']),
    additionalStepNote: z.string().trim().max(NOTE_MAX, `Use ${String(NOTE_MAX)} characters or fewer.`),
    tuition: requiredAmount,
    mandatoryFees: requiredAmount,
    housing: optionalAmount,
    meals: optionalAmount,
    booksAndSupplies: optionalAmount,
    transportation: optionalAmount,
    personal: optionalAmount,
    pell: optionalAmount,
    massGrantPlus: optionalAmount,
    institutionalGrant: optionalAmount,
    otherGrantName: z.string().trim().max(GRANT_NAME_MAX, `Use ${String(GRANT_NAME_MAX)} characters or fewer.`),
    otherGrantAmount: optionalAmount,
    reason: reasonSchema,
  })
  .superRefine((form, context) => {
    if (form.offerType === 'AdditionalStepRequired' && form.additionalStepNote === '') {
      context.addIssue({ code: 'custom', path: ['additionalStepNote'], message: 'Describe the additional step.' });
    }
    if (form.otherGrantAmount !== '' && Number(form.otherGrantAmount) > 0 && form.otherGrantName === '') {
      context.addIssue({ code: 'custom', path: ['otherGrantName'], message: 'Name the other grant.' });
    }
  });
export type AddOfferForm = z.infer<typeof addOfferSchema>;

export const addOfferDefaults: AddOfferForm = {
  studentId: '',
  institutionCode: '',
  programCode: '',
  termCode: '',
  offerType: 'DirectAdmission',
  additionalStepNote: '',
  tuition: '',
  mandatoryFees: '',
  housing: '',
  meals: '',
  booksAndSupplies: '',
  transportation: '',
  personal: '',
  pell: '',
  massGrantPlus: '',
  institutionalGrant: '',
  otherGrantName: '',
  otherGrantAmount: '',
  reason: '',
};

/** Empty amounts are 0, except housing and meals, where empty means the college does not have them. */
export function toCreateOfferRequest(form: AddOfferForm): CreateOfferRequest {
  const amount = (value: string) => (value === '' ? 0 : Number(value));
  const optionalAmount = (value: string) => (value === '' ? null : Number(value));
  const optionalText = (value: string) => (value === '' ? null : value);
  const note = form.offerType === 'AdditionalStepRequired' ? optionalText(form.additionalStepNote) : null;
  return {
    studentId: form.studentId,
    institutionCode: form.institutionCode,
    programCode: optionalText(form.programCode),
    termCode: form.termCode,
    offerType: form.offerType,
    additionalStepNote: note,
    tuition: amount(form.tuition),
    mandatoryFees: amount(form.mandatoryFees),
    housing: optionalAmount(form.housing),
    meals: optionalAmount(form.meals),
    booksAndSupplies: amount(form.booksAndSupplies),
    transportation: amount(form.transportation),
    personal: amount(form.personal),
    pell: amount(form.pell),
    massGrantPlus: amount(form.massGrantPlus),
    institutionalGrant: amount(form.institutionalGrant),
    otherGrantName: optionalText(form.otherGrantName),
    otherGrantAmount: amount(form.otherGrantAmount),
    reason: form.reason.trim(),
  };
}
