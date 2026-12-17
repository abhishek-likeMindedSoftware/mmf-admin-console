import type { ClaimFieldType } from '@/api/claimFormsApi';

/** The answer types in plain words. */
export const claimFieldTypeLabels: Record<string, string> = {
  ShortText: 'Short answer',
  LongText: 'Long answer',
  YesNo: 'Yes or no',
  SingleChoice: 'Pick one',
  MultiChoice: 'Pick any',
  Number: 'Number',
  Date: 'Date',
  Email: 'Email',
  Phone: 'Phone',
  Toggle: 'On or off',
};

/** The answer types a new question can have. */
export const addableClaimFieldTypes: ClaimFieldType[] = ['ShortText', 'LongText', 'YesNo', 'Number', 'Date', 'Email', 'Phone'];
