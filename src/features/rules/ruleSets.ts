import { type FieldPolicyDto, type IdentityQuestionRuleDto, type TaskTemplateDto, humanize } from '@mmf/shared';
import type { RuleSet } from '@/app/paths';
import {
  CODE,
  type ReferenceSetConfig,
  activeColumn,
  enumColumn,
  flag,
  number,
  optional,
  optionalNumber,
  text,
  textColumn,
  yesNoColumn,
} from '@/features/reference/referenceSets';

// The Rules screens (DHE_CONSOLE_PLAN.md section 11, /rules/*): three sets on the reference data engine, one config each.
// The lists mirror Backend/MyMassFuture.Shared/Constants/RuleSetValues.cs and the limits mirror RuleSetDtos.cs.

const options = (values: readonly string[]) => values.map((value) => ({ value, label: humanize(value) }));

const ENTITIES = [
  { value: 'Student', label: 'Student' },
  { value: 'StudentPreference', label: 'Student preference' },
  { value: 'Guardian', label: 'Guardian' },
] as const;
const SECTIONS = options(['Identity', 'School', 'Contact', 'Preferences']);
const FIELD_NAME = { regex: /^[A-Z][A-Za-z0-9]*$/, message: "Enter the field's name as it is in the data model, such as PreferredName." };

/** Each student field an identity question takes its answer from, and the rule that picks the other choices. */
export const DISTRACTOR_RULE_BY_SOURCE: Readonly<Record<string, string>> = {
  HighSchool: 'SameDistrictHighSchools',
  MiddleSchoolName: 'NearbyMiddleSchools',
  GraduationYear: 'AdjacentYears',
  AddressLine1: 'SameCityStreets',
  City: 'NearbyCities',
  MobilePhone: 'RandomDigits',
};
const SOURCE_FIELDS = options(Object.keys(DISTRACTOR_RULE_BY_SOURCE));
const DISTRACTOR_RULES = options(Object.values(DISTRACTOR_RULE_BY_SOURCE));
/**
 * Students answer this many questions (Program Settings IdentityQuestionsPerSet, 3 by default), with at least one about
 * school history. The form warns; the API refuses a change that leaves fewer (REFERENCE_IN_USE).
 */
export const MIN_ACTIVE_IDENTITY_QUESTIONS = 3;

const STAGES = options(['ReviewOffers', 'Claim', 'AfterClaim', 'GetReady']);
const CONDITIONS = options(['Always', 'HasOffers', 'NoActiveClaim', 'ClaimSubmitted', 'HousingOnCampus', 'Under18', 'OpenDocumentRequest']);
const DUE_RULES = options(['None', 'DaysBeforeClaimDeadline', 'DaysBeforeTermStart', 'DaysAfterClaimSubmitted']);
const COMPLETION_MODES = [
  { value: 'Student', label: 'The student' },
  { value: 'System', label: 'The system, on an event' },
] as const;
const CLAIM_EVENTS = options([
  'OfferViewed',
  'OfferSaved',
  'ClaimStarted',
  'StepSaved',
  'ClaimSubmitted',
  'DeliveryQueued',
  'Delivered',
  'Acknowledged',
  'ClaimWithdrawn',
  'SelectionChanged',
  'ProfileUpdated',
  'DocumentUploaded',
]);
const MERGE_FIELDS = ['{{institution}}'];
const MAX_DUE_DAYS = 365;

export const fieldPoliciesConfig: ReferenceSetConfig<FieldPolicyDto> = {
  set: 'field-policies',
  title: 'Field Policies',
  singular: 'field policy',
  description: 'Which record fields students see in their profile, where each comes from, and whether they can change it.',
  searchPlaceholder: 'Record, field, label or section',
  columns: [
    enumColumn('entityName', 'Record', (p) => p.entityName),
    textColumn('fieldName', 'Field', (p) => p.fieldName),
    textColumn('displayLabel', 'Label', (p) => p.displayLabel, 200),
    enumColumn('section', 'Section', (p) => p.section),
    { ...textColumn('sourceLabel', 'Source label', (p) => p.sourceLabel), filter: 'values', groupable: true },
    yesNoColumn('studentEditable', 'Student can edit', (p) => p.studentEditable),
    yesNoColumn('requiresDheReview', 'DHE review', (p) => p.requiresDheReview),
    { field: 'sortOrder', header: 'Order', value: (p) => p.sortOrder, filter: 'number', align: 'end' },
  ],
  fields: [
    { name: 'entityName', label: 'Record', kind: 'select', required: true, options: ENTITIES, lockedOnEdit: true, half: true },
    { name: 'fieldName', label: 'Field', kind: 'text', required: true, maxLength: 60, pattern: FIELD_NAME, lockedOnEdit: true, half: true },
    { name: 'displayLabel', label: 'Label', kind: 'text', required: true, maxLength: 80 },
    { name: 'section', label: 'Section', kind: 'select', required: true, options: SECTIONS, half: true },
    { name: 'sortOrder', label: 'Order', kind: 'number', required: true, min: 0, max: 10_000, half: true },
    {
      name: 'sourceLabel',
      label: 'Source label',
      kind: 'text',
      required: true,
      maxLength: 60,
      hint: 'Shown next to the field, such as "From DESE" or "You added this".',
    },
    { name: 'helpText', label: 'Help text', kind: 'textarea', maxLength: 300 },
    { name: 'studentEditable', label: 'Students can change this field', kind: 'checkbox' },
    {
      name: 'requiresDheReview',
      label: 'A change is checked by DHE before it is saved',
      kind: 'checkbox',
      hint: 'Only for a field students can change.',
    },
  ],
  toForm: (p) => ({
    entityName: p?.entityName ?? '',
    fieldName: p?.fieldName ?? '',
    displayLabel: p?.displayLabel ?? '',
    section: p?.section ?? '',
    sortOrder: p ? String(p.sortOrder) : '0',
    sourceLabel: p?.sourceLabel ?? '',
    helpText: p?.helpText ?? '',
    studentEditable: p?.studentEditable ?? false,
    requiresDheReview: p?.requiresDheReview ?? false,
  }),
  toItem: (v) => ({
    entityName: text(v.entityName),
    fieldName: text(v.fieldName),
    displayLabel: text(v.displayLabel),
    section: text(v.section),
    sortOrder: number(v.sortOrder),
    sourceLabel: text(v.sourceLabel),
    helpText: optional(v.helpText),
    studentEditable: flag(v.studentEditable),
    requiresDheReview: flag(v.requiresDheReview),
  }),
  check: (v) =>
    flag(v.requiresDheReview) && !flag(v.studentEditable)
      ? { field: 'requiresDheReview', message: 'Only a field the student can edit can need DHE review.' }
      : null,
  name: (p) => `${p.entityName}.${p.fieldName}`,
};

/** The warning when a save would leave too few active questions, or none about school history; null when the pool is fine. */
export function identityPoolWarning(active: boolean, schoolHistory: boolean, others: IdentityQuestionRuleDto[]): string | null {
  const otherActive = others.filter((q) => q.isActive);
  const remaining = otherActive.length + (active ? 1 : 0);
  const school = otherActive.filter((q) => q.isSchoolHistory).length + (active && schoolHistory ? 1 : 0);
  if (remaining >= MIN_ACTIVE_IDENTITY_QUESTIONS && school > 0) return null;
  const count = (n: number, word: string) => `${String(n)} ${word}${n === 1 ? '' : 's'}`;
  return (
    `With this change ${count(remaining, 'active question')} would remain, ${String(school)} about school history. ` +
    `Students answer ${String(MIN_ACTIVE_IDENTITY_QUESTIONS)} questions with at least one about school history, so a change that leaves fewer is not saved.`
  );
}

export const identityQuestionsConfig: ReferenceSetConfig<IdentityQuestionRuleDto> = {
  set: 'identity-questions',
  title: 'Identity Questions',
  singular: 'identity question',
  description: 'The questions students answer to link their account to their record. Each set has at least one about school history.',
  searchPlaceholder: 'Code or question',
  columns: [
    textColumn('code', 'Code', (q) => q.code, 160),
    textColumn('prompt', 'Question', (q) => q.prompt, 300),
    enumColumn('sourceField', 'Answer from', (q) => q.sourceField),
    yesNoColumn('isSchoolHistory', 'School history', (q) => q.isSchoolHistory),
    { field: 'choiceCount', header: 'Choices', value: (q) => q.choiceCount, filter: 'number', align: 'end' },
    activeColumn(),
  ],
  fields: [
    {
      name: 'code',
      label: 'Code',
      kind: 'text',
      required: true,
      maxLength: 40,
      pattern: CODE,
      lockedOnEdit: true,
      hint: 'Link attempts keep the code, so it cannot change later.',
    },
    { name: 'prompt', label: 'Question', kind: 'text', required: true, maxLength: 200 },
    { name: 'sourceField', label: 'Right answer from', kind: 'select', required: true, options: SOURCE_FIELDS, half: true },
    {
      name: 'distractorRule',
      label: 'Other choices from',
      kind: 'select',
      required: true,
      options: DISTRACTOR_RULES,
      half: true,
    },
    { name: 'choiceCount', label: 'Choices', kind: 'number', required: true, min: 3, max: 6, hint: 'Shown before "None of these".' },
    { name: 'isSchoolHistory', label: 'About school history', kind: 'checkbox' },
    { name: 'isActive', label: 'Active', kind: 'checkbox' },
  ],
  toForm: (q) => ({
    code: q?.code ?? '',
    prompt: q?.prompt ?? '',
    sourceField: q?.sourceField ?? '',
    distractorRule: q?.distractorRule ?? '',
    choiceCount: q ? String(q.choiceCount) : '4',
    isSchoolHistory: q?.isSchoolHistory ?? false,
    isActive: q?.isActive ?? true,
  }),
  toItem: (v) => ({
    code: text(v.code),
    prompt: text(v.prompt),
    sourceField: text(v.sourceField),
    distractorRule: text(v.distractorRule),
    choiceCount: number(v.choiceCount),
    isSchoolHistory: flag(v.isSchoolHistory),
    isActive: flag(v.isActive),
  }),
  check: (v) => {
    const expected = DISTRACTOR_RULE_BY_SOURCE[text(v.sourceField)];
    const chosen = text(v.distractorRule);
    return expected !== undefined && chosen !== '' && chosen !== expected
      ?{ field: 'distractorRule', message: `Answers from ${text(v.sourceField)} take their other choices from ${humanize(expected).toLowerCase()}.` }
      : null;
  },
  warning: (v, others) => identityPoolWarning(flag(v.isActive), flag(v.isSchoolHistory), others),
  name: (q) => q.code,
};

export const taskTemplatesConfig: ReferenceSetConfig<TaskTemplateDto> = {
  set: 'task-templates',
  title: 'Task Templates',
  singular: 'task template',
  description: 'The checklist tasks students get, when each applies, when it is due and what completes it.',
  searchPlaceholder: 'Code or title',
  columns: [
    { field: 'sortOrder', header: 'Order', value: (t) => t.sortOrder, filter: 'number', align: 'end' },
    textColumn('code', 'Code', (t) => t.code, 180),
    textColumn('title', 'Title', (t) => t.title, 280),
    enumColumn('stage', 'Stage', (t) => t.stage),
    enumColumn('appliesWhen', 'Applies when', (t) => t.appliesWhen),
    {
      ...enumColumn('dueRule', 'Due', (t) => t.dueRule),
      render: (t) => (t.dueRule === 'None' ? 'No due date' : `${String(t.dueDays ?? 0)} ${humanize(t.dueRule).toLowerCase()}`),
    },
    enumColumn('completionMode', 'Completed by', (t) => t.completionMode),
    activeColumn(),
  ],
  fields: [
    {
      name: 'code',
      label: 'Code',
      kind: 'text',
      required: true,
      maxLength: 40,
      pattern: CODE,
      lockedOnEdit: true,
      hint: 'Student tasks keep the code, so it cannot change later.',
    },
    { name: 'title', label: 'Title', kind: 'text', required: true, maxLength: 150, hint: 'You can use {{institution}} for the college name.' },
    { name: 'description', label: 'Description', kind: 'textarea', maxLength: 500 },
    { name: 'stage', label: 'Stage', kind: 'select', required: true, options: STAGES, half: true },
    { name: 'appliesWhen', label: 'Applies when', kind: 'select', required: true, options: CONDITIONS, half: true },
    { name: 'dueRule', label: 'Due', kind: 'select', required: true, options: DUE_RULES, half: true },
    { name: 'dueDays', label: 'Days', kind: 'number', min: 0, max: MAX_DUE_DAYS, half: true, hint: 'Empty when there is no due date.' },
    { name: 'completionMode', label: 'Completed by', kind: 'select', required: true, options: COMPLETION_MODES, half: true },
    { name: 'systemEventCode', label: 'Completing event', kind: 'select', options: CLAIM_EVENTS, half: true },
    { name: 'sortOrder', label: 'Order', kind: 'number', required: true, min: 0, max: 10_000 },
    { name: 'isActive', label: 'Active', kind: 'checkbox', hint: 'Inactive tasks are not given to students; tasks already given stay.' },
  ],
  toForm: (t) => ({
    code: t?.code ?? '',
    title: t?.title ?? '',
    description: t?.description ?? '',
    stage: t?.stage ?? '',
    appliesWhen: t?.appliesWhen ?? '',
    dueRule: t?.dueRule ?? 'None',
    dueDays: t?.dueDays == null ? '' : String(t.dueDays),
    completionMode: t?.completionMode ?? 'Student',
    systemEventCode: t?.systemEventCode ?? '',
    sortOrder: t ? String(t.sortOrder) : '0',
    isActive: t?.isActive ?? true,
  }),
  toItem: (v) => ({
    code: text(v.code),
    title: text(v.title),
    description: optional(v.description),
    stage: text(v.stage),
    appliesWhen: text(v.appliesWhen),
    dueRule: text(v.dueRule),
    dueDays: optionalNumber(v.dueDays),
    completionMode: text(v.completionMode),
    systemEventCode: optional(v.systemEventCode),
    sortOrder: number(v.sortOrder),
    isActive: flag(v.isActive),
  }),
  check: (v) => {
    const unknown = (text(v.title).match(/\{\{[^{}]*\}\}/g) ?? []).find((field) => !MERGE_FIELDS.includes(field));
    if (unknown) return { field: 'title', message: `${unknown} is not a merge field. Use ${MERGE_FIELDS.join(', ')}.` };
    const noDueDate = text(v.dueRule) === 'None';
    if (noDueDate && text(v.dueDays) !== '') return { field: 'dueDays', message: 'Leave the days empty when the task has no due date.' };
    if (!noDueDate && text(v.dueRule) !== '' && text(v.dueDays) === '')
      return { field: 'dueDays', message: 'Enter the number of days for the due rule.' };
    const system = text(v.completionMode) === 'System';
    if (system && text(v.systemEventCode) === '') return { field: 'systemEventCode', message: 'Choose the event that completes the task.' };
    if (!system && text(v.systemEventCode) !== '')
      return { field: 'systemEventCode', message: 'Only a task the system completes has a completing event.' };
    return null;
  },
  name: (t) => t.code,
};

/** Every Rules set by its page segment. */
export const ruleConfigs = {
  'field-policies': fieldPoliciesConfig,
  'identity-questions': identityQuestionsConfig,
  'task-templates': taskTemplatesConfig,
} as const satisfies Record<RuleSet, ReferenceSetConfig<never>>;

export const isRuleSet = (value: string | undefined): value is RuleSet => value !== undefined && Object.hasOwn(ruleConfigs, value);
