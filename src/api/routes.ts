// API routes, relative to VITE_API_BASE_URL (DHE_CONSOLE_PLAN.md section 8.3). The mock handlers use the same constants.

export const AuthRoutes = {
  login: '/auth/console/login',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
  me: '/auth/console/me',
  changePassword: '/auth/change-password',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
  demoPersonas: '/auth/demo/personas',
  demoSignIn: (key: string) => `/auth/demo/${encodeURIComponent(key)}`,
  /** The same route as a pattern, for the mock handlers. */
  demoSignInPattern: '/auth/demo/:key',
} as const;

/** Security > Users and Roles (DHE_CONSOLE_PLAN.md section 8.3), and the pick lists. */
export const AdminRoutes = {
  users: '/console/users',
  user: (id: string) => `/console/users/${encodeURIComponent(id)}`,
  resetPassword: (id: string) => `/console/users/${encodeURIComponent(id)}/reset-password`,
  roles: '/console/roles',
  role: (key: string) => `/console/roles/${encodeURIComponent(key)}`,
  lookups: '/console/lookups',
  /** The same routes as patterns, for the mock handlers. */
  userPattern: '/console/users/:id',
  resetPasswordPattern: '/console/users/:id/reset-password',
  rolePattern: '/console/roles/:key',
} as const;

/** Configuration > Profile Templates, the section library and the question bank (DHE_CONSOLE_PLAN.md section 8.3). */
export const ProfileRoutes = {
  templates: '/console/profile-templates',
  template: (id: string) => `/console/profile-templates/${encodeURIComponent(id)}`,
  templateAction: (id: string, action: 'new-version' | 'validate' | 'publish' | 'retire' | 'history' | 'preview') =>
    `/console/profile-templates/${encodeURIComponent(id)}/${action}`,
  /** The API validates the preview's values (saves nothing). */
  templatePreviewCheck: (id: string) => `/console/profile-templates/${encodeURIComponent(id)}/preview/check`,
  sections: '/console/profile-sections',
  section: (id: string) => `/console/profile-sections/${encodeURIComponent(id)}`,
  questions: '/console/profile-questions',
  question: (id: string) => `/console/profile-questions/${encodeURIComponent(id)}`,
  studentLookup: '/console/students/lookup',
  /** The same routes as patterns, for the mock handlers. */
  templatePattern: '/console/profile-templates/:id',
  templateActionPattern: '/console/profile-templates/:id/:action',
  templatePreviewCheckPattern: '/console/profile-templates/:id/preview/check',
  sectionPattern: '/console/profile-sections/:id',
  questionPattern: '/console/profile-questions/:id',
} as const;

/** Admissions Data > Offer Files (DHE_CONSOLE_PLAN.md section 8.3). Grids are DataGrid resources under /console. */
export const OfferFileRoutes = {
  files: '/console/offer-files',
  template: '/console/offer-files/template',
  file: (id: string) => `/console/offer-files/${encodeURIComponent(id)}`,
  fileAction: (id: string, action: 'validate' | 'reprocess' | 'publish' | 'publish-preview' | 'history') =>
    `/console/offer-files/${encodeURIComponent(id)}/${action}`,
  record: (id: string) => `/console/offer-file-records/${encodeURIComponent(id)}`,
} as const;

/** The Work Queue and the staff linking actions on a student (DHE_CONSOLE_PLAN.md section 8.3). */
export const WorkQueueRoutes = {
  counts: '/console/work-items/counts',
  item: (id: string) => `/console/work-items/${encodeURIComponent(id)}`,
  assign: '/console/work-items/assign',
  resolve: (id: string) => `/console/work-items/${encodeURIComponent(id)}/resolve`,
  student: (id: string) => `/console/students/${encodeURIComponent(id)}`,
  studentAction: (
    id: string,
    action: 'linking' | 'unlock' | 'link' | 'unlink' | 'resend-confirmation' | 'preview-token' | 'impersonation',
  ) =>
    `/console/students/${encodeURIComponent(id)}/${action}`,
} as const;

/** Content blocks, acknowledgments, consents and email templates (DHE_CONSOLE_PLAN.md section 8.3). */
export const ContentRoutes = {
  /** The grid resource of a type (`DataGrid`), under /console. */
  resource: (type: string) => `content/${type}`,
  item: (type: string, id: string) => `/console/content/${type}/${encodeURIComponent(id)}`,
  /** POST creates a new item of the type (acknowledgments, and email templates for a system code). */
  create: (type: string) => `/console/content/${type}`,
  /** The system codes of a type (email templates) and the languages each already has. */
  codes: (type: string) => `/console/content/${type}/codes`,
  itemAction: (type: string, id: string, action: 'new-version' | 'publish' | 'translate' | 'retire') =>
    `/console/content/${type}/${encodeURIComponent(id)}/${action}`,
  preview: '/console/content/preview',
  /** POST adds the system content the database does not have yet (Super Administrators). */
  seedMissing: '/console/system-content/seed',
} as const;

/** Configuration > Document Templates: DOCX letter templates (DHE_CONSOLE_PLAN.md section 8.3). */
export const DocumentTemplateRoutes = {
  templates: '/console/document-templates',
  mergeFields: '/console/document-templates/merge-fields',
  file: (id: string) => `/console/document-templates/${encodeURIComponent(id)}/file`,
  fileLink: (id: string) => `/console/document-templates/${encodeURIComponent(id)}/file-link`,
  preview: (id: string) => `/console/document-templates/${encodeURIComponent(id)}/preview`,
  publish: (id: string) => `/console/document-templates/${encodeURIComponent(id)}/publish`,
} as const;

/** Configuration > Program Settings (DHE_CONSOLE_PLAN.md section 8.3). */
export const SettingsRoutes = {
  settings: '/console/settings',
  reminders: '/console/settings/reminders',
  sendReminders: '/console/settings/reminders/send',
} as const;

/** The Student 360 tabs, Edit contact and Edit record (DHE_CONSOLE_PLAN.md section 8.3). */
export const StudentRoutes = {
  root: '/console/students',
  student: (id: string) => `/console/students/${encodeURIComponent(id)}`,
  tab: (
    id: string,
    tab:
      | 'profile'
      | 'claims'
      | 'guardians'
      | 'history'
      | 'contact'
      | 'record'
      | 'corrections'
      | 'tasks-documents'
      | 'messages'
      | 'notification-log',
  ) =>
    `/console/students/${encodeURIComponent(id)}/${tab}`,
  notificationLogEntry: (id: string, logId: string) =>
    `/console/students/${encodeURIComponent(id)}/notification-log/${encodeURIComponent(logId)}`,
} as const;

/** The Institution detail page (DHE staff, read-only; changes go through Reference Data and the claim forms). */
export const InstitutionRoutes = {
  institution: (id: string) => `/console/institutions/${encodeURIComponent(id)}`,
  tab: (id: string, tab: 'history') => `/console/institutions/${encodeURIComponent(id)}/${tab}`,
} as const;

/** Profile corrections (Program Administrators and Operations Analysts). */
export const CorrectionRoutes = {
  approve: (id: string) => `/console/corrections/${encodeURIComponent(id)}/approve`,
  reject: (id: string) => `/console/corrections/${encodeURIComponent(id)}/reject`,
} as const;

/** The Offers pages: every offer for DHE staff; Withdraw for Program Administrators. */
export const OfferRoutes = {
  root: '/console/offers',
  offer: (id: string) => `/console/offers/${encodeURIComponent(id)}`,
  withdraw: (id: string) => `/console/offers/${encodeURIComponent(id)}/withdraw`,
} as const;

/** The Claims pages: every submitted claim for DHE, a college's own for its user (the API scopes by the token). */
export const ClaimRoutes = {
  claim: (claimNumber: string) => `/console/claims/${encodeURIComponent(claimNumber)}`,
  acknowledge: (claimNumber: string) => `/console/claims/${encodeURIComponent(claimNumber)}/acknowledge`,
  withdraw: (claimNumber: string) => `/console/claims/${encodeURIComponent(claimNumber)}/withdraw`,
} as const;

/** The Data Sources and Field Mappings pages (C7): staff operators read and run, Program Administrators change mappings. */
export const DataSourceRoutes = {
  list: '/console/data-sources',
  dataSource: (id: string) => `/console/data-sources/${encodeURIComponent(id)}`,
  run: (id: string) => `/console/data-sources/${encodeURIComponent(id)}/run`,
  mappings: (id: string) => `/console/data-sources/${encodeURIComponent(id)}/mappings`,
} as const;

/** The Deliveries pages (C6): every delivery for DHE, a college's own for its user (the API scopes by the token). */
export const DeliveryRoutes = {
  delivery: (id: string) => `/console/deliveries/${encodeURIComponent(id)}`,
  resend: (id: string) => `/console/deliveries/${encodeURIComponent(id)}/resend`,
  acknowledge: '/console/deliveries/acknowledge',
} as const;

/** The Messages inbox: every conversation for DHE, a college's own for its user (the API scopes by the token). */
export const ThreadRoutes = {
  list: '/console/threads',
  thread: (id: string) => `/console/threads/${encodeURIComponent(id)}`,
  reply: (id: string) => `/console/threads/${encodeURIComponent(id)}/messages`,
  close: (id: string) => `/console/threads/${encodeURIComponent(id)}/close`,
  reopen: (id: string) => `/console/threads/${encodeURIComponent(id)}/reopen`,
} as const;

/** Document requests: every one for DHE, a college's own for its user (the API scopes by the token). */
export const DocumentRequestRoutes = {
  list: '/console/document-requests',
  students: '/console/document-requests/students',
  detail: (id: string) => `/console/document-requests/${encodeURIComponent(id)}`,
  accept: (id: string) => `/console/document-requests/${encodeURIComponent(id)}/accept`,
  returnIt: (id: string) => `/console/document-requests/${encodeURIComponent(id)}/return`,
  /** One student file by its document id (audited). */
  document: (id: string) => `/console/documents/${encodeURIComponent(id)}/file`,
  documentLink: (id: string) => `/console/documents/${encodeURIComponent(id)}/file-link`,
} as const;

/** The Demo menu (Development and Demo only): the captured outbox grid (`DataGrid` resource `outbox`) and Reset demo. */
export const DemoRoutes = {
  outboxItem: (id: string) => `/console/outbox/${encodeURIComponent(id)}`,
  reset: '/console/demo/reset',
} as const;

/** The console home page (DHE_CONSOLE_PLAN.md section 8.3 "Lookups and overview"). */
export const OverviewRoutes = {
  overview: '/console/overview',
} as const;

/** The side menu badges and the notification bell (DHE_CONSOLE_PLAN.md section 8.3 "Lookups and overview"). */
export const AttentionRoutes = {
  attention: '/console/attention',
} as const;

/** The standard reports (DHE_CONSOLE_PLAN.md section 8.3 "Reports"): JSON, or a CSV or Excel file with `format`. */
export const ReportRoutes = {
  list: '/console/reports',
  report: (code: string) => `/console/reports/${encodeURIComponent(code)}`,
} as const;

/** The report builder and saved reports (DHE_CONSOLE_PLAN.md section 8.3 "Report builder"). */
export const ReportBuilderRoutes = {
  datasets: '/console/report-builder/datasets',
  query: '/console/report-builder/query',
  savedReports: '/console/saved-reports',
  savedReport: (id: string) => `/console/saved-reports/${encodeURIComponent(id)}`,
} as const;
