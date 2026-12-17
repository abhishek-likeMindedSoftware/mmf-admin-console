import { paths } from '@/app/paths';
import {
  STUDENT_TABS,
  contactFormValues,
  contactSchema,
  isStudentTab,
  pageCount,
  portalPreviewUrl,
  studentHeading,
  toContactRequest,
  toWithdrawRequest,
  withdrawClaimSchema,
} from './student360';

const contact = { preferredName: null, email: 'maya@example.org', mobilePhone: '+19785550142', smsOptIn: true, preferredLanguage: 'en' };
const valid = { ...contactFormValues(contact), reason: 'Student called to update her contact details.' };

describe('Student 360 tabs and links', () => {
  it('knows its tabs and leaves the Profile tab out of the link', () => {
    expect(STUDENT_TABS.map((tab) => tab.value)).toEqual([
      'profile',
      'offers',
      'claims',
      'linking',
      'guardians',
      'tasks',
      'documents',
      'messages',
      'notifications',
      'corrections',
      'history',
    ]);
    expect(isStudentTab('history')).toBe(true);
    expect(isStudentTab('corrections')).toBe(true);
    expect(isStudentTab('documents')).toBe(true);
    expect(isStudentTab('files')).toBe(false);
    expect(isStudentTab(undefined)).toBe(false);
    expect(paths.student('s1')).toBe('/students/s1');
    expect(paths.student('s1', 'profile')).toBe('/students/s1');
    expect(paths.student('s1', 'linking')).toBe('/students/s1/linking');
    expect(paths.student('s1', 'tasks')).toBe('/students/s1/tasks');
  });

  it('shows the preferred name only when it differs from the first name', () => {
    expect(studentHeading({ firstName: 'Maya', lastName: 'Santos', preferredName: 'Maya' })).toBe('Maya Santos');
    expect(studentHeading({ firstName: 'Lin', lastName: 'Chen', preferredName: null })).toBe('Lin Chen');
    expect(studentHeading({ firstName: 'Jordan', lastName: 'Pierre', preferredName: 'Jo' })).toBe('Jo Pierre (Jordan Pierre)');
  });

  it('counts at least one page of history', () => {
    expect(pageCount(0, 50)).toBe(1);
    expect(pageCount(50, 50)).toBe(1);
    expect(pageCount(51, 50)).toBe(2);
  });
});

describe('Edit contact form', () => {
  it('fills the form from the record, with blanks for missing values', () => {
    expect(contactFormValues(contact)).toEqual({
      preferredName: '',
      email: 'maya@example.org',
      mobilePhone: '+19785550142',
      smsOptIn: true,
      preferredLanguage: 'en',
      reason: '',
    });
  });

  it('checks the email, phone, language and reason the way the API does', () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
    expect(contactSchema.safeParse({ ...valid, email: '' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...valid, email: 'not an email' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, mobilePhone: '12' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, preferredLanguage: '' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, reason: 'short' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...valid, preferredName: 'a'.repeat(61) }).success).toBe(false);
  });

  it('sends blanks as null and turns text messages off without a mobile phone', () => {
    expect(toContactRequest({ ...valid, preferredName: ' Mia ', mobilePhone: ' ' })).toEqual({
      preferredName: 'Mia',
      email: 'maya@example.org',
      mobilePhone: null,
      smsOptIn: false,
      preferredLanguage: 'en',
      reason: 'Student called to update her contact details.',
    });
  });
});

describe('Student 360 claim actions', () => {
  const withdraw = { reasonCode: 'Other', reason: 'The student asked DHE by phone to withdraw.' };

  it('needs a withdraw reason code and an audit reason, as the API does', () => {
    expect(withdrawClaimSchema.safeParse(withdraw).success).toBe(true);
    expect(withdrawClaimSchema.safeParse({ ...withdraw, reasonCode: ' ' }).success).toBe(false);
    expect(withdrawClaimSchema.safeParse({ ...withdraw, reasonCode: 'x'.repeat(41) }).success).toBe(false);
    expect(withdrawClaimSchema.safeParse({ ...withdraw, reason: 'short' }).success).toBe(false);
  });

  it('trims what it sends', () => {
    expect(toWithdrawRequest({ reasonCode: ' Other ', reason: ` ${withdraw.reason} ` })).toEqual(withdraw);
  });

  it('opens the portal preview page with the token encoded', () => {
    expect(portalPreviewUrl('http://localhost:5173', 'a.b+c/d')).toBe('http://localhost:5173/preview?token=a.b%2Bc%2Fd');
  });
});

