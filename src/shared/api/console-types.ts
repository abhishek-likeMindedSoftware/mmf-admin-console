// Console contract types (DHE_CONSOLE_PLAN.md section 8.2). Each milestone adds the types its pages use; the section
// stays the source of truth, and the mock handlers import from here so TypeScript catches any drift.
import type { ActorType, IsoDate, IsoDateTime, Paged, Region, Segment } from './types';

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
  email?: string | null;
  mobilePhone?: string | null;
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

/** One email sent about a student (`GET /console/students/{id}/notification-log`). The body is not sent to the console. */
export interface NotificationLogEntryDto {
  id: string;
  sentAt: IsoDateTime;
  channel: 'Email' | 'Sms' | 'InApp';
  to: string;
  recipientName: string | null;
  subject: string;
  templateCode: string | null;
  provider: string;
  status: 'Sent' | 'Failed';
  errorMessage: string | null;
}

/** `GET /console/students/{id}/notification-log/{logId}`: the email as sent, single-use tokens shown as `hidden`. */
export interface NotificationLogDetailDto extends NotificationLogEntryDto {
  providerMessageId: string | null;
  linkUrl: string | null;
  bodyHtml: string;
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

/** The username and password do not change here. The email changes only for a Super Administrator. */
export interface UpdateUserRequest {
  /** Null or the current email changes nothing. */
  email?: string | null;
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
  /** Staff who can take work items (Program Administrators and Operations Analysts); empty for other callers. */
  assignableUsers: UserRef[];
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

// ---------- offer files (B5, plan 8.2 and 8.3) ----------
export type OfferFileStatus = 'Received' | 'Validating' | 'Validated' | 'Published' | 'Superseded' | 'Failed';
export type RecordStatus = 'Valid' | 'Error' | 'Duplicate' | 'Fixed' | 'Loaded';
export type OfferType = 'DirectAdmission' | 'AdditionalStepRequired';
export type OfferStatus = 'Available' | 'Claimed' | 'Withdrawn' | 'Expired' | 'Superseded';

/** `GET /console/offer-files`: one row of the Offer Files grid. */
export interface OfferFileRowDto {
  id: string;
  fileName: string;
  version: number;
  term: TermRef;
  status: OfferFileStatus;
  isCurrent: boolean;
  totalRows: number;
  /** Rows that are Valid, Fixed or Loaded. */
  validRows: number;
  errorRows: number;
  duplicateRows: number;
  /** The display name of the person who uploaded it. */
  uploadedBy: string;
  receivedAt: IsoDateTime;
  validatedAt: IsoDateTime | null;
  publishedAt: IsoDateTime | null;
}

export type OfferFileStep = 'Received' | 'Validated' | 'Published';

/** `GET /console/offer-files/{id}`: the file, its timeline, what publishing did and the actions. */
export interface OfferFileDetailDto extends OfferFileRowDto {
  timeline: { step: OfferFileStep; at: IsoDateTime | null; by: string | null }[];
  offersCreated: number;
  offersUpdated: number;
  offersSuperseded: number;
  /** Validate, Reprocess and Publish. */
  actions: ActionStateDto[];
}

/** One row of an offer file with its validation result. `rawData` is keyed by the layout's column names. */
export interface OfferFileRecordDto {
  id: string;
  rowNumber: number;
  status: RecordStatus;
  sasid: string | null;
  /** "Last, First" of the matched student; null when the SASID matched no one. */
  studentName: string | null;
  institutionCode: string | null;
  programCode: string | null;
  offerType: string | null;
  errorMessages: string[];
  rawData: Record<string, string>;
  offerId: string | null;
}

/** `PUT /console/offer-file-records/{id}`: the corrected row; the API checks it again. */
export interface FixRecordRequest {
  rawData: Record<string, string>;
}

/** `GET /console/offer-files/{id}/publish-preview`: what publishing would do. */
export interface PublishPreviewDto {
  toCreate: number;
  toUpdate: number;
  toSupersede: number;
  claimedUnchanged: number;
  errorRowsRemaining: number;
  supersedesVersion: number | null;
}

/** An offer in console lists (the Offers tab of an offer file). */
export interface ConsoleOfferRowDto {
  id: string;
  student: StudentRef;
  institution: InstitutionRef;
  programName: string | null;
  term: TermRef;
  offerType: OfferType;
  status: OfferStatus;
  /** Whole dollars, a sample figure. */
  estimatedNetCost: number;
  fileVersion: number;
  issuedAt: IsoDateTime;
}

// ---------- work queue and linking (B6, plan 8.2 and 8.3) ----------
export type WorkItemType =
  | 'UnmatchedStudent'
  | 'LockedAccount'
  | 'OfferFileError'
  | 'DeliveryFailure'
  | 'ProfileCorrection'
  | 'StudentQuestion';
export type WorkItemStatus = 'New' | 'InProgress' | 'Resolved';
export type WorkItemPriority = 'Low' | 'Normal' | 'High';
export type LinkStep = 'FindRecord' | 'VerifyIdentity';
/** Issued: a question set handed out (answered on the same row); Unlocked: staff cleared a lock. */
export type LinkResult =
  'NoMatch' | 'MultipleMatches' | 'Matched' | 'Passed' | 'Failed' | 'Locked' | 'Issued' | 'Unlocked';

/** `GET /console/work-items`: one row of the Work Queue grid. */
export interface WorkItemRowDto {
  id: string;
  /** WQ-1042. */
  number: string;
  type: WorkItemType;
  priority: WorkItemPriority;
  status: WorkItemStatus;
  student: StudentRef | null;
  summary: string;
  assignedTo: UserRef | null;
  dueDate: IsoDate;
  /** Open and due before today (Eastern Time). */
  isOverdue: boolean;
  createdAt: IsoDateTime;
}

/** `GET /console/work-items/counts`: the numbers on the chips, open items only. */
export interface WorkItemCountsDto {
  allOpen: number;
  byType: Partial<Record<WorkItemType, number>>;
  assignedToMe: number;
  overdue: number;
}

/** One linking step attempt. Never holds identity question answers. */
export interface LinkAttemptDto {
  id: string;
  occurredAt: IsoDateTime;
  accountEmail: string;
  step: LinkStep;
  enteredFirstName: string | null;
  enteredLastName: string | null;
  enteredDateOfBirth: IsoDate | null;
  candidate: StudentRef | null;
  questionCodesAsked: string[];
  result: LinkResult;
  failedSetCount: number;
}

export type WorkItemRelated =
  | { kind: 'LinkAttempts'; attempts: LinkAttemptDto[] }
  | { kind: 'OfferFileRecord'; offerFileId: string; fileVersion: number; record: OfferFileRecordDto }
  | { kind: 'ProfileChangeRequest'; correction: CorrectionDto };

/** A short student card, embedded in a work item. */
export interface StudentSummaryDto {
  id: string;
  displayName: string;
  sasidLast4: string;
  highSchool: string;
  classYear: number;
  linkStatus: LinkStatus;
  isUnder18: boolean;
  offerCount: number;
  claim: { claimNumber: string; status: ClaimStatus } | null;
}

/** `GET /console/work-items/{id}`. */
export interface WorkItemDetailDto extends WorkItemRowDto {
  related: WorkItemRelated | null;
  studentSummary: StudentSummaryDto | null;
  history: AuditEntryDto[];
  resolutionNote: string | null;
  resolvedAt: IsoDateTime | null;
  resolvedBy: string | null;
  /** AssignToMe, Resolve, Unlock, LinkToStudent, SearchStudents, Fix, ApproveCorrection and RejectCorrection, as they apply to the item. */
  actions: ActionStateDto[];
}

/** A null user assigns the items to the caller. */
export interface AssignWorkItemsRequest {
  ids: string[];
  assignToUserId: string | null;
}

/** 10 to 1000 characters. */
export interface ResolveWorkItemRequest {
  note: string;
}

/** `GET /console/students/{id}`: the Student 360 header. */
/**
 * A record's newest link invitation. Accepted: the student created their account but has not yet found the record and
 * answered the identity questions, so the record is still not linked.
 */
export interface StudentInvitationSummaryDto {
  status: 'Sent' | 'Accepted' | 'Expired';
  email: string;
  sentAt: IsoDateTime;
  expiresAt: IsoDateTime;
  acceptedAt: IsoDateTime | null;
}

export interface Student360Dto {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  preferredName: string | null;
  sasidLast4: string;
  dateOfBirth: IsoDate;
  age: number;
  isUnder18: boolean;
  highSchool: string;
  district: string;
  classYear: number;
  linkStatus: LinkStatus;
  linkedAccountEmail: string | null;
  linkedAt: IsoDateTime | null;
  completenessPercent: number;
  counts: {
    offers: number;
    claims: number;
    openTasks: number;
    documents: number;
    openThreads: number;
    openCorrections: number;
  };
  /** The submitted claim (Submitted, Delivered or Acknowledged) that Withdraw claim acts on; null when none. */
  submittedClaimNumber: string | null;
  /** The newest link invitation while the record has no account; null once linked or when none was sent. */
  invitation: StudentInvitationSummaryDto | null;
  /** Unlock, LinkToStudent, Unlink, WithdrawClaim, ResendConfirmation and ViewAsStudent. */
  actions: ActionStateDto[];
}

/** `POST /console/students/{id}/resend-confirmation`: when the confirmation email went again. */
export interface ConfirmationSentDto {
  sentAt: IsoDateTime;
}

/** `POST /console/students/{id}/preview-token`: a five-minute, read-only portal token for "View as student". */
export interface PreviewTokenDto {
  token: string;
  expiresAt: IsoDateTime;
}

/**
 * `POST /console/students/{id}/impersonation` (Program Administrators and Operations Analysts): the portal address to open
 * in a new tab, signed in as the student. It carries a single-use code that works until `expiresAt` (60 seconds).
 */
export interface ImpersonationStartDto {
  url: string;
  expiresAt: IsoDateTime;
}

/** `POST /console/claims/{claimNumber}/withdraw` (Program Administrators): a WithdrawReason lookup code and a reason of 10 to 500 characters. */
export interface WithdrawOnBehalfRequest {
  reasonCode: string;
  reason: string;
}

/** `GET /console/students/{id}/linking`: the Linking tab. */
export interface StudentLinkingTabDto {
  linkStatus: LinkStatus;
  linkedAccountEmail: string | null;
  failedSetCount: number;
  attempts: LinkAttemptDto[];
  /** Every active identity question with the answer the portal accepts; `answer` is null when the record has no value (the question is skipped). */
  identityAnswers: IdentityAnswerKeyDto[];
}

/** One identity question and its right answer, worked out from the record. */
export interface IdentityAnswerKeyDto {
  code: string;
  prompt: string;
  isSchoolHistory: boolean;
  answer: string | null;
}

/** Links the record to the account of one of its sign-in attempts. */
export interface LinkStudentRequest {
  linkAttemptId: string;
  reason: string;
}

// ---------- Student 360 tabs (DHE_CONSOLE_PLAN.md section 8.3) ----------
export type HousingInterest = 'OnCampus' | 'Commute' | 'Undecided';
export type DeliveryStatus = 'Queued' | 'Sent' | 'Delivered' | 'Failed' | 'Acknowledged';
export type GuardianAccessStatus = 'Invited' | 'Active' | 'Revoked' | 'Expired';

/** The contact fields Edit contact changes, as they are now. */
export interface StudentContactDto {
  preferredName: string | null;
  email: string | null;
  mobilePhone: string | null;
  smsOptIn: boolean;
  preferredLanguage: string;
}

/** The school record fields Edit record changes, as they are now (the address and middle school are in `dese`). */
export interface StudentRecordDto {
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  dateOfBirth: IsoDate;
  /** The DESE organization code of the student's high school. */
  highSchoolCode: string;
  graduationYear: number;
}

/** `GET /console/students/{id}/profile` and the result of `PUT .../contact` and `PUT .../record`. */
export interface StudentProfileTabDto {
  /** The full SASID, staff only. */
  sasid: string;
  /** The resolved student profile template, read only; null when no template is published. */
  form: ProfileFormDto | null;
  /** Bound fields staff may change through Edit contact. */
  staffEditableFields: string[];
  contact: StudentContactDto;
  /** The names, date of birth, high school and graduation year Edit record changes. */
  record: StudentRecordDto;
  /** The DESE home address and middle school (Edit record changes them). */
  dese: StudentDeseFactsDto;
}

/** The DESE home address and middle school the identity questions are answered from. */
export interface StudentDeseFactsDto {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  middleSchoolName: string | null;
}

/** `GET /console/students/{id}/claims`: one claim row. */
export interface ConsoleClaimRowDto {
  id: string;
  claimNumber: string;
  student: StudentRef;
  institution: InstitutionRef;
  programName: string | null;
  status: ClaimStatus;
  housingInterest: HousingInterest | null;
  submittedAt: IsoDateTime | null;
  deliveryStatus: DeliveryStatus | null;
}

/** `GET /console/students/{id}/guardians`: one guardian access row. */
export interface ConsoleGuardianAccessDto {
  id: string;
  guardianName: string | null;
  inviteEmail: string;
  relationship: string;
  status: GuardianAccessStatus;
  canSeeOffers: boolean;
  canSeeClaimStatus: boolean;
  canGetReminders: boolean;
  invitedAt: IsoDateTime | null;
  acceptedAt: IsoDateTime | null;
  revokedAt: IsoDateTime | null;
  /** The guardian's My details answers, read only; null when none. */
  details: ProfileFormDto | null;
}

/** `PUT /console/students/{id}/contact`: replaces the contact fields. Empty clears preferred name, email or mobile phone. */
export interface UpdateStudentContactRequest {
  preferredName: string | null;
  email: string | null;
  mobilePhone: string | null;
  smsOptIn: boolean;
  preferredLanguage: string;
  reason: string;
}

/**
 * `PUT /console/students/{id}/record` (staff who change records): replaces the names, date of birth, high school,
 * graduation year, middle school and home address. Not the SASID. Blank optional text is sent as null.
 */
export interface UpdateStudentRecordRequest {
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  dateOfBirth: IsoDate;
  /** The DESE organization code of an active high school, or the student's current one. */
  highSchoolCode: string;
  graduationYear: number;
  middleSchoolName: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  reason: string;
}

// ---------- reference data (DHE_CONSOLE_PLAN.md section 8.3 "Settings and reference data") ----------
export type Credential = 'Certificate' | 'Associate' | 'Bachelor';
/** `Portal` is the college's own view of the console: nothing is sent, so a record is Delivered as soon as it is saved. */
export type ChannelType = 'Portal' | 'RestApi' | 'Sftp' | 'Crm';

export interface InstitutionDto {
  id: string;
  code: string;
  name: string;
  shortName: string;
  slug: string;
  segment: Segment;
  region: Region;
  /** Required on save; null only on colleges saved before addresses were kept. */
  addressLine1: string | null;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string | null;
  latitude: number;
  longitude: number;
  housingAvailable: boolean;
  /** Students claiming a spot may choose more than one program (false: one program). */
  allowMultiplePrograms: boolean;
  isParticipating: boolean;
  isActive: boolean;
  websiteUrl: string | null;
  admissionsEmail: string | null;
  admissionsPhone: string | null;
  overview: string | null;
  highlights: string | null;
  undergraduateEnrollment: number | null;
}
export interface ProgramRefDto {
  id: string;
  institutionCode: string;
  code: string;
  name: string;
  credential: Credential;
  interestAreaCode: string;
  directAdmissionEligible: boolean;
  isActive: boolean;
}
export interface TermDetailDto {
  id: string;
  code: string;
  name: string;
  startDate: IsoDate;
  claimWindowOpensAt: IsoDateTime;
  claimDeadlineAt: IsoDateTime;
  changeSelectionDeadlineAt: IsoDateTime | null;
  isCurrent: boolean;
}
export interface HighSchoolDto {
  id: string;
  deseOrgCode: string;
  name: string;
  district: string;
  city: string;
  isActive: boolean;
}
export interface InterestAreaDto {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
}
export interface LookupValueDto {
  id: string;
  /** The id of an active lookup category; sent on save, fixed once created. */
  lookupCategoryId: string;
  /** The category's code; read only. */
  category: string;
  /** The category's name; read only. */
  categoryName: string;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
}
/** A lookup list (`/console/reference/lookup-categories`). `isSystem`, `valueCount` and `questionCount` are read only. */
export interface LookupCategoryDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  sortOrder: number;
  isActive: boolean;
  /** Active values in the list. */
  valueCount: number;
  /** Active profile questions that take their choices from the list. */
  questionCount: number;
}
export interface ChannelDto {
  id: string;
  institutionCode: string;
  channelType: ChannelType;
  endpointUrl: string | null;
  /** A key vault secret name only, never a secret. */
  secretName: string | null;
  payloadVersion: string;
  isActive: boolean;
}

// ---------- institution detail (DHE_CONSOLE_PLAN.md section 8.3 "Institution detail") ----------
/** Tab counts over every term. `claims` counts submitted claims only; `users` the college's active console accounts. */
export interface InstitutionCountsDto {
  programs: number;
  directAdmissionPrograms: number;
  offers: number;
  claims: number;
  users: number;
}
/** One term's figures: offers leave out Superseded and Withdrawn; claims submitted are Submitted, Delivered and Acknowledged. */
export interface InstitutionTermFiguresDto {
  termCode: string;
  termName: string;
  offers: number;
  offersClaimed: number;
  claimsSubmitted: number;
  claimsAcknowledged: number;
  failedDeliveries: number;
}
/** `GET /console/institutions/{id}`: the college, its delivery channel (the active one, else an inactive one), counts and the current term. */
export interface InstitutionDetailDto {
  institution: InstitutionDto;
  channel: ChannelDto | null;
  counts: InstitutionCountsDto;
  /** Null when no term is current. */
  currentTerm: InstitutionTermFiguresDto | null;
}
// The Rules sets on the same endpoints (field-policies, identity-questions, task-templates; Program Administrators only).
export type TaskStage = 'ReviewOffers' | 'Claim' | 'AfterClaim' | 'GetReady';
export type TaskCondition =
  'Always' | 'HasOffers' | 'NoActiveClaim' | 'ClaimSubmitted' | 'HousingOnCampus' | 'Under18' | 'OpenDocumentRequest';
export type DueRule = 'None' | 'DaysBeforeClaimDeadline' | 'DaysBeforeTermStart' | 'DaysAfterClaimSubmitted';
export type CompletionMode = 'System' | 'Student';
export type ClaimEventType =
  | 'OfferViewed'
  | 'OfferSaved'
  | 'ClaimStarted'
  | 'StepSaved'
  | 'ClaimSubmitted'
  | 'DeliveryQueued'
  | 'Delivered'
  | 'Acknowledged'
  | 'ClaimWithdrawn'
  | 'SelectionChanged'
  | 'ProfileUpdated'
  | 'DocumentUploaded';

export interface FieldPolicyDto {
  id: string;
  /** Student, StudentPreference or Guardian; fixed once created. */
  entityName: string;
  /** Unique with entityName; fixed once created. */
  fieldName: string;
  section: string;
  displayLabel: string;
  sourceLabel: string;
  studentEditable: boolean;
  /** Only for a field the student can edit. */
  requiresDheReview: boolean;
  helpText: string | null;
  sortOrder: number;
}
/** A question in the identity question pool (the portal's question with choices is a different shape). */
export interface IdentityQuestionRuleDto {
  id: string;
  code: string;
  prompt: string;
  sourceField: string;
  isSchoolHistory: boolean;
  /** The rule that goes with sourceField. */
  distractorRule: string;
  choiceCount: number;
  isActive: boolean;
}
export interface TaskTemplateDto {
  id: string;
  code: string;
  title: string;
  description: string | null;
  stage: TaskStage;
  appliesWhen: TaskCondition;
  dueRule: DueRule;
  /** Required unless dueRule is None; null for None. */
  dueDays: number | null;
  completionMode: CompletionMode;
  /** The ClaimEventType that completes a System task; null for a Student task. */
  systemEventCode: ClaimEventType | null;
  sortOrder: number;
  isActive: boolean;
}

/** `POST` and `PUT /console/reference/{set}`; the id inside `item` is ignored. */
export interface SaveReferenceRequest<T> {
  item: T;
  reason: string;
}

// ---------- claims (E19, the college and DHE receive a submitted claim) ----------

/** `GET /console/claims`: one row of the Claims grid (submitted claims only). */
export interface ClaimListRowDto {
  id: string;
  claimNumber: string;
  studentId: string | null;
  studentName: string;
  sasidLast4: string;
  highSchool: string;
  institution: string;
  program: string;
  housing: HousingInterest | null;
  status: ClaimStatus;
  submittedAt: IsoDateTime | null;
}

export interface ConsoleClaimDetailDto {
  claimNumber: string;
  status: ClaimStatus;
  student: {
    /** Null for a college user: they have no Student 360. */
    studentId: string | null;
    firstName: string;
    lastName: string;
    preferredName: string | null;
    sasidLast4: string;
    email: string | null;
    mobilePhone: string | null;
    highSchool: string;
    classYear: number;
    /** Always set: who a document request from this claim is for (a college user has no `studentId`). */
    requestStudentId: string;
  };
  institution: string;
  institutionId: string;
  term: string;
  program: string | null;
  programUndecided: boolean;
  housing: HousingInterest | null;
  accommodationFlag: boolean;
  llcInterest: boolean;
  typedName: string | null;
  contactEmail: string | null;
  contactMobilePhone: string | null;
  contactSmsOptIn: boolean;
  requiresGuardianConsent: boolean;
  submittedAt: IsoDateTime | null;
  acknowledgedAt: IsoDateTime | null;
  withdrawnAt: IsoDateTime | null;
  withdrawReason: string | null;
  canAcknowledge: boolean;
  collegeAnswers: { section: string; question: string; answer: string }[];
  /** The student's profile answers (a college sees only the questions delivered to colleges). */
  profileAnswers: { section: string; question: string; answer: string }[];
  acknowledgments: { title: string; version: number; acceptedAt: IsoDateTime }[];
  events: { type: string; summary: string; actor: string; occurredAt: IsoDateTime }[];
  /** The claim's records sent to the college, newest first (C6 Deliveries). */
  deliveries: {
    id: string;
    action: 'Claim' | 'Withdraw';
    status: DeliveryStatus;
    attemptCount: number;
    lastAttemptAt: IsoDateTime | null;
    createdAt: IsoDateTime;
  }[];
  /** Every program the student chose, in order (program is the first); empty when not sure yet. */
  programs: string[];
}

// ---------- Messages (the staff inbox) ----------
export interface ConsoleThreadRowDto {
  id: string;
  subject: string;
  studentId: string;
  studentName: string;
  sasidLast4: string;
  with: string;
  category: 'Question' | 'General' | 'DocumentRequest';
  status: 'Open' | 'Closed';
  lastMessageAt: string;
  unreadCount: number;
  preview: string;
}
export interface ConsoleMessageDto {
  id: string;
  senderType: 'Student' | 'Guardian' | 'Staff' | 'Institution' | 'System';
  senderLabel: string;
  body: string;
  sentAt: string;
}
export interface ConsoleThreadDto extends Omit<ConsoleThreadRowDto, 'preview'> {
  messages: ConsoleMessageDto[];
}

// ---------- Document requests ----------
export interface ConsoleDocumentRequestDto {
  id: string;
  studentId: string;
  studentName: string;
  sasidLast4: string;
  title: string;
  instructions: string | null;
  requestedBy: string;
  status: 'Requested' | 'Uploaded' | 'Accepted' | 'Returned';
  dueDate: string | null;
  requestedAt: string | null;
  returnReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  /** The newest upload's file name. */
  uploadedFileName: string | null;
  canReview: boolean;
  /** Uploads the student has not removed. */
  uploadCount: number;
}
/** `GET /console/document-requests/{id}`, and the result of create, accept and return. */
export interface ConsoleDocumentRequestDetailDto {
  request: ConsoleDocumentRequestDto;
  /** Newest first; each opens through `GET /console/documents/{id}/file`. */
  uploads: StudentDocumentDto[];
  /** Accept, Return. */
  actions: ActionStateDto[];
}
/** `GET /console/document-requests/students?search=`: one student in the New request picker (at most 50, narrowed by the search). */
export interface DocumentRequestStudentDto {
  studentId: string;
  name: string;
  /** What tells two students apart: a college sees the claim number and status, DHE staff the SASID's last four digits. */
  detail: string;
}

export interface CreateDocumentRequestRequest {
  /** Required unless `studentId` is sent. The console picks a student by id; the SASID stays for other callers. */
  sasid?: string;
  /** The student picked in the console; it wins over `sasid`. */
  studentId?: string;
  title: string;
  instructions?: string;
  dueDate?: string;
}

// ---------- Profile corrections (plan 8.2 and 8.3) ----------
export type ChangeRequestStatus = 'Submitted' | 'InReview' | 'Approved' | 'Rejected';
/** A school record field a student can ask DHE to correct. */
export type CorrectionField =
  'FirstName' | 'MiddleName' | 'LastName' | 'DateOfBirth' | 'HighSchool' | 'GraduationYear' | 'Address';

/** `GET /console/corrections` rows, the Student 360 Corrections tab and the result of approve and reject. */
export interface CorrectionDto {
  id: string;
  student: StudentRef;
  fieldName: CorrectionField;
  /** "Legal last name". */
  fieldLabel: string;
  currentValue: string;
  requestedValue: string;
  reason: string;
  supportingDocument: { id: string; fileName: string } | null;
  status: ChangeRequestStatus;
  submittedAt: IsoDateTime;
  reviewedBy: string | null;
  reviewedAt: IsoDateTime | null;
  resolutionNote: string | null;
  workItemNumber: string | null;
  workItemId: string | null;
  /** Approve and Reject. */
  actions: ActionStateDto[];
}

/** 10 to 500 characters, kept on the request and in the audit log. */
export interface ResolveCorrectionRequest {
  resolutionNote: string;
}

// ---------- Offers (plan 8.3, Offers and claims) ----------
/** Whole dollars, sample figures. */
export interface OfferCostDto {
  tuition: number;
  mandatoryFees: number;
  housing: number | null;
  meals: number | null;
  booksAndSupplies: number;
  transportation: number;
  personal: number;
  totalCost: number;
  totalGrants: number;
  estimatedNetCost: number;
  isSampleFigure: boolean;
}
export type AidType = 'FederalPell' | 'MassGrantPlus' | 'StateGrant' | 'Institutional' | 'Scholarship' | 'Other';
export interface AidItemDto {
  aidType: AidType;
  name: string;
  amount: number;
  isGrant: boolean;
  isEstimate: boolean;
}

/** `POST /console/students` (Program Administrators): a new student record. Blank optional text is sent as null. */
export interface CreateStudentRequest {
  sasid: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  preferredName: string | null;
  dateOfBirth: IsoDate;
  /** The DESE organization code of an active high school. */
  highSchoolCode: string;
  graduationYear: number;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  email: string | null;
  mobilePhone: string | null;
  preferredLanguage: string | null;
  reason: string;
}

/** `POST /console/offers` (Program Administrators): one offer typed in by hand. Money is whole dollars, sample figures. */
export interface CreateOfferRequest {
  studentId: string;
  institutionCode: string;
  programCode: string | null;
  termCode: string;
  offerType: OfferType;
  additionalStepNote: string | null;
  tuition: number;
  mandatoryFees: number;
  housing: number | null;
  meals: number | null;
  booksAndSupplies: number;
  transportation: number;
  personal: number;
  pell: number;
  massGrantPlus: number;
  institutionalGrant: number;
  otherGrantName: string | null;
  otherGrantAmount: number;
  reason: string;
}

/** `GET /console/offers/{id}`. */
export interface ConsoleOfferDetailDto extends ConsoleOfferRowDto {
  offerFileId: string;
  additionalStepNote: string | null;
  costs: OfferCostDto;
  aid: AidItemDto[];
  /** The claim on this offer that is not withdrawn. */
  claimNumber: string | null;
  /** Withdraw and Delete. */
  actions: ActionStateDto[];
}

// ---------- Student 360 Tasks and documents ----------
export type StudentTaskStatus = 'NotStarted' | 'Done';
export interface TaskDto {
  id: string;
  title: string;
  stage: TaskStage;
  dueDate: IsoDate | null;
  status: StudentTaskStatus;
  isOverdue: boolean;
  completionMode: CompletionMode;
  institutionShortName: string | null;
  linkUrl: string | null;
}
export interface StudentDocumentDto {
  id: string;
  category: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: IsoDateTime;
  source: 'Student' | 'Guardian' | 'Staff' | 'Institution' | 'System';
  canRemove: boolean;
}
/** `GET /console/students/{id}/tasks-documents`. */
export interface StudentTasksDocumentsTabDto {
  tasks: TaskDto[];
  documents: StudentDocumentDto[];
  requests: ConsoleDocumentRequestDto[];
}

// ---------- Demo (plan 8.3, Demo only) ----------
/** One captured email or text message; `html` comes only from `GET /console/outbox/{id}`. */
export interface OutboxItemDto {
  id: string;
  channel: 'Email' | 'Sms';
  to: string;
  subject: string | null;
  bodyPreview: string;
  html: string | null;
  templateCode: string | null;
  student: StudentRef | null;
  sentAt: IsoDateTime;
}
export type MayaState = 'fresh' | 'claimed';
export interface ResetDemoRequest {
  mayaState: MayaState;
}
export interface ResetDemoResultDto {
  resetAt: IsoDateTime;
  mayaState: MayaState;
  /** One plain sentence for each thing the reset put back. */
  changes: string[];
}
