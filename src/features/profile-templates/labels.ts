import type {
  ConsoleLookupsDto,
  ProfileAudience,
  ProfileFieldType,
  ProfileTemplatePurpose,
  ProfileTemplateRowDto,
} from '@mmf/shared';

/** Every answer type, in the order the type picker lists them. */
export const fieldTypeLabels: Record<ProfileFieldType, string> = {
  ShortText: 'Short text',
  LongText: 'Paragraph',
  Email: 'Email',
  Phone: 'Phone',
  Number: 'Whole number',
  Decimal: 'Decimal number',
  Currency: 'Dollar amount',
  Date: 'Date',
  Year: 'Year',
  YesNo: 'Yes or no',
  Toggle: 'On or off switch',
  SingleChoice: 'Pick one',
  MultiChoice: 'Pick any',
  Ranking: 'Rank in order',
  Acknowledgement: 'Checkbox to agree',
  Signature: 'Typed signature',
  File: 'File upload',
  Address: 'Address',
  Matrix: 'Grid of choices',
  Content: 'Text only (no answer)',
  Display: 'Show a record value',
  Reference: 'Repeat another answer',
  Calculation: 'Calculated value',
  Hidden: 'Hidden (staff only)',
};

/** One line under the type picker: what the person sees and what is stored. */
export const fieldTypeHints: Record<ProfileFieldType, string> = {
  ShortText: 'One line of text, with optional length limits and a format pattern.',
  LongText: 'Several lines of text with a character counter.',
  Email: 'An email address, checked for the right form.',
  Phone: 'A phone number, stored in international form (+16175550142).',
  Number: 'A whole number, with optional limits and steps.',
  Decimal: 'A number with up to 4 decimal places, such as a GPA.',
  Currency: 'A dollar amount, whole dollars unless cents are allowed.',
  Date: 'A calendar date, with optional earliest, latest and past or future rules.',
  Year: 'A four-digit year.',
  YesNo: 'Two buttons: Yes and No.',
  Toggle: 'A switch that is off until turned on.',
  SingleChoice: 'One choice from a list: buttons for short lists, a dropdown for long ones.',
  MultiChoice: 'Any number of choices from a list, with optional limits.',
  Ranking: 'Choices from a list put in order of preference.',
  Acknowledgement: 'A box the person checks to agree to a statement.',
  Signature: 'The person types their full name to sign a statement; it must match the record.',
  File: 'A document upload, checked for type and size.',
  Address: 'Street, city, state and ZIP code.',
  Matrix: 'A table of rows and columns to tick.',
  Content: 'Text the person reads; nothing is answered.',
  Display: 'A read-only value from the record or another answer.',
  Reference: 'Shows an earlier question again; both places edit the same answer.',
  Calculation: 'A read-only result worked out from other answers.',
  Hidden: 'A value kept for DHE only; students never see it.',
};

export const fieldTypeOptions = Object.entries(fieldTypeLabels).map(([value, label]) => ({ value, label }));

/** Types that pick from a choice category. */
export const isChoiceType = (type: ProfileFieldType) =>
  type === 'SingleChoice' || type === 'MultiChoice' || type === 'Ranking';

export const purposeLabels: Record<ProfileTemplatePurpose, string> = {
  Profile: 'Profile',
  ClaimQuestions: 'Claim questions',
};

export const audienceLabels: Record<ProfileAudience, string> = {
  Student: 'Students',
  Guardian: 'Parents and guardians',
};

/** "Fall 2027" or "Every term". */
export const termLabel = (code: string | null, lookups: ConsoleLookupsDto | undefined) =>
  code ? (lookups?.terms.find((term) => term.code === code)?.name ?? code) : 'Every term';

/** "UMass Lowell" or "Every college"; only claim questions are for one college. */
export const collegeLabel = (
  row: Pick<ProfileTemplateRowDto, 'purpose' | 'institutionCode'>,
  lookups?: ConsoleLookupsDto,
) =>
  row.purpose !== 'ClaimQuestions'
    ? 'Not college specific'
    : row.institutionCode
      ? (lookups?.institutions.find((item) => item.code === row.institutionCode)?.shortName ?? row.institutionCode)
      : 'Every college';

/** A section or question key from a title: "About you" becomes "about_you". */
export const toKey = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, 'k_$1')
    .slice(0, 60);
