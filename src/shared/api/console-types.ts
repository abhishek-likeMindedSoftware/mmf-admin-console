// Console contract types (DHE_CONSOLE_PLAN.md section 8.2). Each milestone adds the types its pages use; the section
// stays the source of truth, and the mock handlers import from here so TypeScript catches any drift.
import type { ActorType, IsoDate, IsoDateTime, Paged, Segment } from './types';

// ---------- common ----------
/** The roles every installation has. Administrators can add more (RoleDto), so a role key is any string. */
export type BuiltInRole =
  'SuperAdministrator' | 'ProgramAdministrator' | 'OperationsAnalyst' | 'ReadOnly' | 'InstitutionUser';
export type ConsoleRole = BuiltInRole | (string & {});

export interface RoleRef {
  key: ConsoleRole;
  name: string;
}

export interface GridResult<T> extends Paged<T> {
  groups: { value: string; label: string; count: number }[] | null;
}

// ---------- grids (plan 8.1 "Grid queries") ----------
export type GridFilterOp = 'eq' | 'ne' | 'in' | 'contains' | 'gte' | 'lte' | 'isnull' | 'notnull';
export type LinkStatus = 'NotLinked' | 'LinkedByVerification' | 'LinkedByDhe' | 'Locked';
export type ClaimStatus = 'Draft' | 'Submitted' | 'Delivered' | 'Acknowledged' | 'Withdrawn';

/** `GET /console/students`: one row of the Students grid. */
export interface StudentRowDto {
  id: string;
  lastName: string;
  firstName: string;
  preferredName: string | null;
  sasidLast4: string;
  highSchool: string;
  district: string;
  classYear: number;
  linkStatus: LinkStatus;
  offerCount: number;
  claim: { claimNumber: string; status: ClaimStatus } | null;
  lastActivityAt: IsoDateTime | null;
}

export interface ColumnValueDto {
  value: string;
  label: string;
  count: number;
}

/** 10 to 500 characters. */
export interface ReasonRequest {
  reason: string;
}

export interface ActionStateDto {
  action: string;
  allowed: boolean;
  reason: string | null;
}

export interface UserRef {
  userId: string;
  displayName: string;
}

export interface InstitutionRef {
  code: string;
  shortName: string;
  slug: string;
  segment: Segment;
}

export interface TermRef {
  code: string;
  name: string;
}

export interface AuditEntryDto {
  id: string;
  occurredAt: IsoDateTime;
  actorType: ActorType;
  actorId: string;
  action: string;
  entityName: string;
  entityId: string;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  correlationId: string;
}

// ---------- auth ----------
export type ConsoleEnvironment = 'Development' | 'Demo' | 'Test' | 'Production';

export interface ConsoleMeDto {
  userId: string;
  email: string;
  displayName: string;
  roles: RoleRef[];
  /** Everything the user's roles allow, worked out by the API (DHE_CONSOLE_PLAN.md section 7.3). */
  permissions: string[];
  institution: InstitutionRef | null;
  mustChangePassword: boolean;
  environment: ConsoleEnvironment;
  demoEnabled: boolean;
}

export interface ConsoleLoginResponse {
  accessToken: string;
  accessTokenExpiresAt: IsoDateTime;
  user: ConsoleMeDto;
}

export type ConsolePersonaKey = 'superadmin' | 'erin' | 'luis' | 'dana' | 'readonly';

export interface ConsolePersonaDto {
  key: ConsolePersonaKey;
  displayName: string;
  description: string;
  role: ConsoleRole;
}

/** Sign in with the email (it contains "@") or the username. */
export interface LoginRequest {
  userNameOrEmail: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

/** Body of refresh and logout: which app's refresh cookie to use. */
export interface AppSessionRequest {
  app: 'console';
}

// ---------- users and roles (Security) ----------
/** Staff roles see every college; college roles see one college and need one on the user. */
export type RoleAudience = 'Staff' | 'Institution';

export interface RoleDto {
  key: ConsoleRole;
  name: string;
  description: string;
  audience: RoleAudience;
  permissions: string[];
  /** Built in: the key and audience cannot change. */
  isSystem: boolean;
  /** Super Administrator: always every permission, never edited. */
  isLocked: boolean;
  userCount: number;
}

export interface SaveRoleRequest {
  name: string;
  description: string;
  audience: RoleAudience;
  permissions: string[];
  reason: string;
}

export interface ConsoleUserDto {
  id: string;
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  /** "First Last". */
  displayName: string;
  phoneNumber: string | null;
  roles: RoleRef[];
  institution: InstitutionRef | null;
  isActive: boolean;
  mustChangePassword: boolean;
  lastSignInAt: IsoDateTime | null;
}

/** A new console account with the first password the administrator chooses. */
export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  phoneNumber: string | null;
  password: string;
  /** True: the user must choose their own password at first sign-in. */
  mustChangePassword: boolean;
  roles: ConsoleRole[];
  institutionCode: string | null;
  reason: string;
}

/** The email, username and password do not change here. */
export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  roles: ConsoleRole[];
  institutionCode: string | null;
  isActive: boolean;
  reason: string;
}

/** The temporary password is shown once and never again. */
export interface TemporaryPasswordDto {
  user: ConsoleUserDto;
  temporaryPassword: string;
}

/** A LookupValue category that choice questions take their choices from (Reference > Lookups). */
export interface ChoiceCategoryDto {
  code: string;
  name: string;
  choices: { code: string; label: string }[];
}

/** `GET /console/lookups`: pick lists. Later milestones add their lists here. */
export interface ConsoleLookupsDto {
  institutions: InstitutionRef[];
  terms: TermRef[];
  choiceCategories: ChoiceCategoryDto[];
}

// ---------- profile templates (02-data-model section 12; ProfileFieldType and ProfileRuleSet as in portal plan 8.2) ----------
export type PublishStatus = 'Draft' | 'Published' | 'Retired';
export type ProfileTemplatePurpose = 'Profile' | 'ClaimQuestions';
export type ProfileAudience = 'Student' | 'Guardian';
/** Every question type: what it stores, its settings and checks are in docs/mymassfuture/profile-question-types.md. */
export type ProfileFieldType =
  | 'ShortText'
  | 'LongText'
  | 'Email'
  | 'Phone'
  | 'Number'
  | 'Decimal'
  | 'Currency'
  | 'Date'
  | 'Year'
  | 'YesNo'
  | 'Toggle'
  | 'SingleChoice'
  | 'MultiChoice'
  | 'Ranking'
  | 'Acknowledgement'
  | 'Signature'
  | 'File'
  | 'Address'
  | 'Matrix'
  | 'Content'
  | 'Display'
  | 'Reference'
  | 'Calculation'
  | 'Hidden';
export type ProfileRuleOp =
  'isTrue' | 'isFalse' | 'isFilled' | 'isBlank' | 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains';
export interface ProfileConditionGroup {
  match?: 'all' | 'any';
  conditions: { fact: string; op: ProfileRuleOp; value?: unknown }[];
}
export interface ProfileRuleSet {
  showWhen?: ProfileConditionGroup;
  requireWhen?: ProfileConditionGroup;
}
export type DateRule = 'any' | 'past' | 'pastOrToday' | 'future' | 'todayOrFuture';
export type CalculationResultType = 'number' | 'currency' | 'text' | 'boolean' | 'date';
export interface MatrixOption {
  code: string;
  label: string;
}

/** The settings for a question's type (profile-question-types.md section 2); the API keeps only the keys that apply. */
export interface ProfileQuestionConfig {
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  patternMessage?: string;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  allowCents?: boolean;
  minDate?: IsoDate;
  maxDate?: IsoDate;
  dateRule?: DateRule;
  unique?: boolean;
  phoneCountry?: 'US' | 'any';
  display?: 'auto' | 'radio' | 'dropdown';
  allowedChoices?: string[];
  minSelections?: number;
  maxSelections?: number;
  maxItems?: number;
  acceptedFileTypes?: string[];
  maxSizeMb?: number;
  allowedStates?: string[];
  zipFormat?: 'zip5' | 'zip5or9';
  rows?: MatrixOption[];
  columns?: MatrixOption[];
  multiplePerRow?: boolean;
  requireEveryRow?: boolean;
  lockedCells?: string[];
  statement?: string;
  matchFact?: 'student.fullName' | 'guardian.fullName';
  source?: string;
  referenceKey?: string;
  expression?: string;
  resultType?: CalculationResultType;
  storeResult?: boolean;
  defaultValue?: string;
  markdown?: string;
}

export interface ProfileTemplateRowDto {
  id: string;
  code: string;
  name: string;
  purpose: ProfileTemplatePurpose;
  audience: ProfileAudience;
  termCode: string | null;
  institutionCode: string | null;
  version: number;
  status: PublishStatus;
  sectionCount: number;
  questionCount: number;
  submissionCount: number;
  publishedAt: IsoDateTime | null;
  publishedBy: string | null;
}

export interface ProfileTemplateDetailDto extends ProfileTemplateRowDto {
  description: string | null;
  /** Top-level placements, in order. */
  sections: { sectionId: string; sortOrder: number }[];
  /** The placed sections (with their sub-sections) and their questions, so the builder and preview need no other call. */
  library: { sections: ProfileSectionAdminDto[]; questions: ProfileQuestionAdminDto[] };
  otherVersions: { id: string; version: number; status: PublishStatus }[];
  /** Edit, NewVersion, Publish, Retire. */
  actions: ActionStateDto[];
}

export interface SaveProfileTemplateRequest {
  code: string;
  name: string;
  description: string | null;
  purpose: ProfileTemplatePurpose;
  audience: ProfileAudience;
  termCode: string | null;
  institutionCode: string | null;
  sectionIds: string[];
  copyFromId?: string | null;
}

/** The languages besides English that sections and questions carry wording for. English is the base fields. */
export type TranslationLanguage = 'es' | 'zh' | 'ar' | 'ru';
export type FormLanguage = 'en' | TranslationLanguage;

export interface SectionTranslation {
  title: string;
  description: string | null;
}

export interface QuestionTranslation {
  label: string;
  helpText: string | null;
  placeholder: string | null;
}

export interface ProfileSectionQuestionDto {
  questionId: string;
  sortOrder: number;
  isRequired: boolean;
  rules: ProfileRuleSet | null;
  isActive: boolean;
}

export interface ProfileSectionAdminDto {
  id: string;
  sectionKey: string;
  title: string;
  description: string | null;
  parentSectionId: string | null;
  isRepeatable: boolean;
  minEntries: number | null;
  maxEntries: number | null;
  rules: ProfileRuleSet | null;
  sortOrder: number;
  isActive: boolean;
  translations: Partial<Record<TranslationLanguage, SectionTranslation>>;
  questions: ProfileSectionQuestionDto[];
  subSectionIds: string[];
  usedInTemplates: { id: string; code: string; version: number; status: PublishStatus }[];
}

export interface ProfileQuestionAdminDto {
  id: string;
  questionKey: string;
  label: string;
  helpText: string | null;
  placeholder: string | null;
  fieldType: ProfileFieldType;
  choiceCategory: string | null;
  config: ProfileQuestionConfig;
  /** 'Student.FirstName' when bound to a FieldPolicy. */
  boundField: string | null;
  includeInDelivery: boolean;
  isActive: boolean;
  /** Above 0 locks the key, type and choice category. */
  answerCount: number;
  translations: Partial<Record<TranslationLanguage, QuestionTranslation>>;
  usedInSections: { id: string; sectionKey: string }[];
}

export interface SaveProfileSectionRequest {
  item: Omit<ProfileSectionAdminDto, 'id' | 'subSectionIds' | 'usedInTemplates'>;
  reason: string;
}

export interface SaveProfileQuestionRequest {
  item: Omit<ProfileQuestionAdminDto, 'id' | 'answerCount' | 'usedInSections' | 'boundField'>;
  reason: string;
}

// ---------- the rendered form (portal plan 8.2): template preview, Student 360 and the portal ----------
export interface AddressValue {
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}
/** Matrix answers: the chosen column codes per row code. */
export type MatrixValue = Record<string, string[]>;
/** Date: IsoDate; File: document id; MultiChoice and Ranking: choice codes (in order for Ranking). */
export type ProfileAnswerValue = string | number | boolean | string[] | AddressValue | MatrixValue | null;

export interface ProfileQuestionDto {
  key: string;
  label: string;
  helpText: string | null;
  placeholder: string | null;
  fieldType: ProfileFieldType;
  choices: { code: string; label: string }[] | null;
  config: ProfileQuestionConfig;
  /** Whose answer it shows and edits: its own key, or a Reference's target. Values and facts are keyed by it. */
  valueKey: string;
  /** A Reference's target; the API sends a Reference with the target's fieldType, choices and config. */
  referenceKey: string | null;
  /** When the stored answer was saved: Acknowledgement and Signature show "Signed on". */
  answeredAt: IsoDateTime | null;
  isRequired: boolean;
  rules: ProfileRuleSet | null;
  /** 'Student.FirstName': the value lives on the record and the FieldPolicy decides edits. */
  boundField: string | null;
  sourceLabel: string | null;
  editable: boolean;
  requiresReview: boolean;
  value: ProfileAnswerValue;
  displayValue: string | null;
  pendingCorrection: { requestedValue: string; submittedAt: IsoDateTime; status: 'Submitted' | 'InReview' } | null;
}

export interface ProfileSectionDto {
  key: string;
  title: string;
  description: string | null;
  rules: ProfileRuleSet | null;
  isRepeatable: boolean;
  minEntries: number | null;
  maxEntries: number | null;
  /** For a repeatable section: the question definitions (the values are in entries). */
  questions: ProfileQuestionDto[];
  entries: { id: string; values: Record<string, ProfileAnswerValue> }[] | null;
  subSections: ProfileSectionDto[];
}

export interface ProfileFormDto {
  templateCode: string;
  templateVersion: number;
  title: string;
  readOnly: boolean;
  /** student.isUnder18, student.graduationYear, student.state, claim.institutionCode, ... for the rule evaluator. */
  facts: Record<string, string | number | boolean | null>;
  completenessPercent: number;
  missingRequired: { sectionKey: string; questionKey: string; label: string }[];
  sections: ProfileSectionDto[];
}

/** `GET /console/students/lookup?q=`: up to 10 students by name or SASID, for pickers such as "Preview as". */
export interface StudentRef {
  studentId: string;
  displayName: string;
  lastName: string;
  firstName: string;
  sasidLast4: string;
}

export interface ProfileTemplateProblemDto {
  sectionKey: string | null;
  questionKey: string | null;
  message: string;
}

/** `POST /console/profile-templates/{id}/preview/check`: the API validates the preview's values (saves nothing). */
export interface PreviewCheckRequest {
  lang: FormLanguage;
  studentId: string | null;
  values: Record<string, ProfileAnswerValue>;
  entries: Record<string, { id: string; values: Record<string, ProfileAnswerValue> }[]>;
}

export interface PreviewCheckDto {
  errors: { sectionKey: string; entryId: string | null; questionKey: string; codes: string[] }[];
  calculated: Record<string, ProfileAnswerValue>;
}
