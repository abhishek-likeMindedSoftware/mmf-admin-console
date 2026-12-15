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
  studentAction: (id: string, action: 'linking' | 'unlock' | 'link' | 'unlink') =>
    `/console/students/${encodeURIComponent(id)}/${action}`,
} as const;

/** The Student 360 tabs and Edit contact (DHE_CONSOLE_PLAN.md section 8.3). */
export const StudentRoutes = {
  tab: (id: string, tab: 'profile' | 'claims' | 'guardians' | 'history' | 'contact') =>
    `/console/students/${encodeURIComponent(id)}/${tab}`,
} as const;

/** The Claims pages: every submitted claim for DHE, a college's own for its user (the API scopes by the token). */
export const ClaimRoutes = {
  claim: (claimNumber: string) => `/console/claims/${encodeURIComponent(claimNumber)}`,
  acknowledge: (claimNumber: string) => `/console/claims/${encodeURIComponent(claimNumber)}/acknowledge`,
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
  accept: (id: string) => `/console/document-requests/${encodeURIComponent(id)}/accept`,
  returnIt: (id: string) => `/console/document-requests/${encodeURIComponent(id)}/return`,
  file: (id: string) => `/console/document-requests/${encodeURIComponent(id)}/file`,
} as const;
