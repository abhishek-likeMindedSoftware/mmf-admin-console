import type {
  ChoiceCategoryDto,
  ProfileAudience,
  ProfileQuestionAdminDto,
  ProfileSectionAdminDto,
  ProfileTemplatePurpose,
  PublishStatus,
  TermRef,
} from '@mmf/shared';

// The seed profile templates (portal plan 10.6, console plan 9.3): student_profile v1 and a Draft v2 that adds career
// plans, guardian_details v1 and umass_lowell_claim v1.

export type MockProfileQuestion = Omit<ProfileQuestionAdminDto, 'usedInSections'>;
export type MockProfileSection = Omit<ProfileSectionAdminDto, 'subSectionIds' | 'usedInTemplates'>;

export interface MockProfileTemplate {
  id: string;
  code: string;
  name: string;
  description: string | null;
  purpose: ProfileTemplatePurpose;
  audience: ProfileAudience;
  termCode: string | null;
  institutionCode: string | null;
  version: number;
  status: PublishStatus;
  /** Top-level sections, in order. */
  sectionIds: string[];
  submissionCount: number;
  publishedAt: string | null;
  publishedBy: string | null;
}

export const termFixtures: TermRef[] = [
  { code: 'FA2027', name: 'Fall 2027' },
  { code: 'SP2028', name: 'Spring 2028' },
];

const choices = (...labels: string[]) =>
  labels.map((label) => ({ code: label.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), label }));

export const choiceCategoryFixtures: ChoiceCategoryDto[] = [
  {
    code: 'SupportNeeds',
    name: 'Support needs',
    choices: choices('Tutoring', 'Disability services', 'Counseling', 'Help with financial aid', 'Child care'),
  },
  { code: 'ContactTime', name: 'Contact times', choices: choices('Morning', 'Afternoon', 'Evening') },
  { code: 'Language', name: 'Languages', choices: choices('English', 'Spanish', 'Chinese', 'Arabic', 'Russian') },
  {
    code: 'InterestArea',
    name: 'Interest areas',
    choices: choices('Business', 'Health', 'STEM', 'Education', 'Arts', 'Trades and technology', 'Undecided'),
  },
  { code: 'UmlOrientation', name: 'UMass Lowell orientation dates', choices: choices('June 12', 'June 26', 'July 10') },
  {
    code: 'CollegePriority',
    name: 'College priorities',
    choices: [
      { code: 'COST', label: 'Cost' },
      { code: 'DISTANCE', label: 'Distance from home' },
      { code: 'PROGRAMS', label: 'Programs offered' },
      { code: 'HOUSING', label: 'Housing' },
      { code: 'SIZE', label: 'Campus size' },
    ],
  },
  { code: 'EmptyList', name: 'Empty list (no choices yet)', choices: [] },
];

const question = (
  id: string,
  questionKey: string,
  label: string,
  fieldType: MockProfileQuestion['fieldType'],
  extra: Partial<MockProfileQuestion> = {},
): MockProfileQuestion => ({
  id,
  questionKey,
  label,
  helpText: null,
  placeholder: null,
  fieldType,
  choiceCategory: null,
  config: {},
  boundField: null,
  includeInDelivery: true,
  isActive: true,
  answerCount: 0,
  translations: {},
  ...extra,
});

export const profileQuestionFixtures = (): MockProfileQuestion[] => [
  question('q-first-name', 'first_name', 'First name', 'ShortText', { boundField: 'Student.FirstName' }),
  question('q-last-name', 'last_name', 'Last name', 'ShortText', { boundField: 'Student.LastName' }),
  question('q-birth-date', 'date_of_birth', 'Date of birth', 'Date', { boundField: 'Student.DateOfBirth' }),
  question('q-high-school', 'high_school', 'High school', 'ShortText', { boundField: 'Student.HighSchool' }),
  question('q-grad-year', 'graduation_year', 'Graduation year', 'Number', { boundField: 'Student.GraduationYear' }),
  question('q-email', 'email', 'Email', 'Email', { boundField: 'Student.Email' }),
  question('q-mobile', 'mobile_phone', 'Mobile phone', 'Phone', { boundField: 'Student.MobilePhone' }),
  question('q-first-gen', 'first_generation', 'Will you be the first in your family to go to college?', 'YesNo', {
    answerCount: 212,
    translations: {
      es: {
        label: '¿Serás la primera persona de tu familia en ir a la universidad?',
        helpText: null,
        placeholder: null,
      },
    },
  }),
  question('q-has-siblings', 'has_siblings_in_college', 'Do you have brothers or sisters in college now?', 'YesNo', {
    answerCount: 198,
  }),
  question('q-sibling-college', 'sibling_college', 'Which college?', 'ShortText', {
    config: { maxLength: 100 },
    answerCount: 41,
  }),
  question('q-support', 'support_needs', 'What support would help you in college?', 'MultiChoice', {
    choiceCategory: 'SupportNeeds',
    helpText: 'Optional. Choose any that apply.',
    answerCount: 120,
  }),
  question('q-career', 'career_interest', 'Which career area interests you most?', 'SingleChoice', {
    choiceCategory: 'InterestArea',
  }),
  question('q-contact-time', 'preferred_contact_time', 'When is the best time to reach you?', 'SingleChoice', {
    choiceCategory: 'ContactTime',
    includeInDelivery: false,
    answerCount: 64,
  }),
  question('q-language', 'preferred_language', 'Which language do you prefer?', 'SingleChoice', {
    choiceCategory: 'Language',
    includeInDelivery: false,
    answerCount: 64,
  }),
  question(
    'q-uml-orientation',
    'uml_orientation_session',
    'Which orientation session will you attend?',
    'SingleChoice',
    {
      choiceCategory: 'UmlOrientation',
      answerCount: 9,
    },
  ),
  question('q-uml-honors', 'uml_honors_interest', 'Are you interested in the Honors College?', 'YesNo', {
    answerCount: 9,
  }),
  question('q-transcript', 'final_transcript', 'Upload your final transcript', 'File', {
    config: { acceptedFileTypes: ['pdf'] },
  }),
  // Household and plans (06-seed-data): one question of each newer type.
  question('q-home-address', 'home_address', 'Home address', 'Address'),
  question('q-household-size', 'household_size', 'How many people live in your household?', 'Number', {
    helpText: 'Count yourself.',
    config: { min: 1, max: 20 },
  }),
  question('q-household-income', 'household_income', 'Yearly household income (estimate)', 'Currency', {
    helpText: 'A sample figure is fine. This is not a financial aid application.',
    config: { min: 0, max: 1000000 },
    includeInDelivery: false,
  }),
  question('q-income-per-person', 'income_per_person', 'Income per person (estimate)', 'Calculation', {
    config: {
      expression: 'if({household_size} > 0, {household_income} / {household_size}, null)',
      resultType: 'currency',
    },
    includeInDelivery: false,
  }),
  question('q-gpa', 'high_school_gpa', 'High school GPA', 'Decimal', {
    placeholder: '3.40',
    config: { min: 0, max: 5, decimals: 2 },
  }),
  question('q-start-year', 'expected_start_year', 'When do you expect to start college?', 'Year', {
    config: { min: 2027, max: 2030 },
  }),
  question('q-text-updates', 'wants_text_updates', 'Send me text message updates', 'Toggle', {
    includeInDelivery: false,
  }),
  question('q-priorities', 'college_priorities', 'What matters most in choosing a college?', 'Ranking', {
    choiceCategory: 'CollegePriority',
    helpText: 'Rank up to three.',
    config: { maxItems: 3 },
  }),
  question('q-availability', 'weekly_availability', 'When can you attend campus events?', 'Matrix', {
    config: {
      rows: [
        { code: 'weekdays', label: 'Weekdays' },
        { code: 'weekends', label: 'Weekends' },
      ],
      columns: [
        { code: 'morning', label: 'Morning' },
        { code: 'afternoon', label: 'Afternoon' },
        { code: 'evening', label: 'Evening' },
      ],
      multiplePerRow: true,
    },
  }),
  question(
    'q-first-gen-confirm',
    'first_generation_confirm',
    'Please confirm: first in your family to go to college?',
    'Reference',
    {
      config: { referenceKey: 'first_generation' },
    },
  ),
  question('q-high-school-display', 'high_school_display', 'Your high school', 'Display', {
    config: { source: 'student.highSchool' },
    includeInDelivery: false,
  }),
  question('q-outreach-notes', 'dhe_outreach_notes', 'DHE outreach notes', 'Hidden', { includeInDelivery: false }),
  question('q-signature', 'profile_signature', 'Your signature', 'Signature', {
    config: { statement: 'I confirm the information in my profile is true and complete.' },
  }),
];

const placements = (...entries: [string, boolean][]) =>
  entries.map(([questionId, isRequired], index) => ({
    questionId,
    sortOrder: index + 1,
    isRequired,
    rules: null,
    isActive: true,
  }));

const section = (
  id: string,
  sectionKey: string,
  title: string,
  questions: MockProfileSection['questions'],
  extra: Partial<MockProfileSection> = {},
): MockProfileSection => ({
  id,
  sectionKey,
  title,
  description: null,
  parentSectionId: null,
  isRepeatable: false,
  minEntries: null,
  maxEntries: null,
  rules: null,
  sortOrder: 1,
  isActive: true,
  translations: {},
  questions,
  ...extra,
});

export const profileSectionFixtures = (): MockProfileSection[] => [
  section(
    's-identity',
    'identity',
    'Identity',
    placements(['q-first-name', true], ['q-last-name', true], ['q-birth-date', true]),
    {
      description: 'From your school record. Ask for a correction if something is wrong.',
    },
  ),
  section('s-school', 'school', 'School', placements(['q-high-school', true], ['q-grad-year', true])),
  section('s-contact', 'contact', 'Contact', placements(['q-email', true], ['q-mobile', false])),
  section(
    's-about',
    'about_you',
    'About you',
    placements(['q-first-gen', true], ['q-has-siblings', false], ['q-support', false]),
    { translations: { es: { title: 'Sobre ti', description: null } } },
  ),
  section(
    's-siblings',
    'siblings_in_college',
    'Brothers and sisters in college',
    placements(['q-sibling-college', true]),
    {
      parentSectionId: 's-about',
      isRepeatable: true,
      minEntries: 1,
      maxEntries: 6,
      rules: { showWhen: { match: 'all', conditions: [{ fact: 'answer:has_siblings_in_college', op: 'isTrue' }] } },
    },
  ),
  section('s-career', 'career_plans', 'Career plans', placements(['q-career', false])),
  section(
    's-household',
    'household_and_plans',
    'Household and plans',
    placements(
      ['q-high-school-display', false],
      ['q-home-address', true],
      ['q-household-size', false],
      ['q-household-income', false],
      ['q-income-per-person', false],
      ['q-gpa', false],
      ['q-start-year', false],
      ['q-text-updates', false],
      ['q-priorities', false],
      ['q-availability', false],
      ['q-first-gen-confirm', false],
      ['q-outreach-notes', false],
      ['q-signature', true],
    ),
    { sortOrder: 6 },
  ),
  section(
    's-guardian-contact',
    'guardian_contact',
    'How to reach you',
    placements(['q-contact-time', true], ['q-language', true]),
  ),
  section(
    's-uml',
    'uml_questions',
    'Questions from UMass Lowell',
    placements(['q-uml-orientation', true], ['q-uml-honors', false]),
  ),
];

const PUBLISHED_AT = '2026-11-02T14:30:00Z';

export const profileTemplateFixtures = (): MockProfileTemplate[] => [
  {
    id: 'pt-student-1',
    code: 'student_profile',
    name: 'Student profile',
    description: 'The profile every student confirms. The default for every term.',
    purpose: 'Profile',
    audience: 'Student',
    termCode: null,
    institutionCode: null,
    version: 1,
    status: 'Published',
    sectionIds: ['s-identity', 's-school', 's-contact', 's-about'],
    submissionCount: 380,
    publishedAt: PUBLISHED_AT,
    publishedBy: 'Erin Walsh',
  },
  {
    id: 'pt-student-2',
    code: 'student_profile',
    name: 'Student profile',
    description: 'Adds career plans for Fall 2027.',
    purpose: 'Profile',
    audience: 'Student',
    termCode: null,
    institutionCode: null,
    version: 2,
    status: 'Draft',
    sectionIds: ['s-identity', 's-school', 's-contact', 's-about', 's-career', 's-household'],
    submissionCount: 0,
    publishedAt: null,
    publishedBy: null,
  },
  {
    id: 'pt-guardian-1',
    code: 'guardian_details',
    name: 'Guardian details',
    description: 'What a parent or guardian tells DHE about themselves. Never sent to colleges.',
    purpose: 'Profile',
    audience: 'Guardian',
    termCode: null,
    institutionCode: null,
    version: 1,
    status: 'Published',
    sectionIds: ['s-guardian-contact'],
    submissionCount: 64,
    publishedAt: PUBLISHED_AT,
    publishedBy: 'Erin Walsh',
  },
  {
    id: 'pt-uml-1',
    code: 'umass_lowell_claim',
    name: 'UMass Lowell claim questions',
    description: 'Asked when a student claims a spot at UMass Lowell.',
    purpose: 'ClaimQuestions',
    audience: 'Student',
    termCode: null,
    institutionCode: 'UML',
    version: 1,
    status: 'Published',
    sectionIds: ['s-uml'],
    submissionCount: 9,
    publishedAt: PUBLISHED_AT,
    publishedBy: 'Erin Walsh',
  },
];
