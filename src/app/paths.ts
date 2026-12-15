// Console routes (DHE_CONSOLE_PLAN.md section 7.5). Build links from these, never from string literals in pages.

export const paths = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  changePassword: '/change-password',
  forbidden: '/forbidden',

  overview: '/',
  workQueue: '/work-queue',
  workItem: (id: string) => `/work-queue/${encodeURIComponent(id)}`,
  students: '/students',
  student: (id: string, tab?: StudentTab) =>
    `/students/${encodeURIComponent(id)}${tab && tab !== 'profile' ? `/${tab}` : ''}`,
  corrections: '/corrections',
  offerFiles: '/offer-files',
  offerFile: (id: string, tab?: OfferFileTab) =>
    `/offer-files/${encodeURIComponent(id)}${tab && tab !== 'overview' ? `/${tab}` : ''}`,
  offers: '/offers',
  claims: '/claims',
  messages: '/messages',
  message: (id: string) => `/messages/${encodeURIComponent(id)}`,
  claim: (claimNumber: string) => `/claims/${encodeURIComponent(claimNumber)}`,
  deliveries: '/deliveries',
  dataSources: '/data-sources',
  fieldMappings: '/field-mappings',
  documentRequests: '/document-requests',
  contentRules: '/content-rules',
  content: (type: ContentType) => `/content/${type}`,
  documentTemplates: '/document-templates',
  rules: (page: RulesPage) => `/rules/${page}`,
  claimForms: '/claim-forms',
  profileTemplates: '/profile-templates',
  profileTemplate: (id: string, tab?: TemplateTab) =>
    `/profile-templates/${encodeURIComponent(id)}${tab && tab !== 'build' ? `/${tab}` : ''}`,
  profileSections: '/profile-sections',
  profileQuestions: '/profile-questions',
  referenceData: '/reference',
  reference: (set: ReferenceSet) => `/reference/${set}`,
  reports: '/reports',
  reportBuilder: '/report-builder',
  savedViews: '/saved-views',
  users: '/admin/users',
  roles: '/admin/roles',
  audit: '/admin/audit',
  demoOutbox: '/demo/outbox',
  demoReset: '/demo/reset',
} as const;

export type ContentType = 'blocks' | 'acknowledgments' | 'consents' | 'email-templates';
export type StudentTab = 'profile' | 'offers' | 'claims' | 'linking' | 'guardians' | 'history';
export type OfferFileTab = 'overview' | 'rows' | 'errors' | 'offers' | 'history';
export type TemplateTab = 'build' | 'preview' | 'versions' | 'history';
export type RulesPage = 'settings' | 'field-policies' | 'identity-questions' | 'task-templates';
export type ReferenceSet =
  'institutions' | 'programs' | 'terms' | 'high-schools' | 'interest-areas' | 'lookups' | 'channels';

/** Where "Search students" sends staff: the Students grid with the quick search set. */
export const studentSearchPath = (query: string) => `${paths.students}?${new URLSearchParams({ q: query }).toString()}`;
