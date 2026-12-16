// Console routes (DHE_CONSOLE_PLAN.md section 7.5). Build links from these, never from string literals in pages.
import type { ContentType } from '@mmf/shared';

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
  offer: (id: string) => `/offers/${encodeURIComponent(id)}`,
  claims: '/claims',
  messages: '/messages',
  message: (id: string) => `/messages/${encodeURIComponent(id)}`,
  claim: (claimNumber: string) => `/claims/${encodeURIComponent(claimNumber)}`,
  deliveries: '/deliveries',
  delivery: (id: string, tab?: DeliveryTab) =>
    `/deliveries/${encodeURIComponent(id)}${tab && tab !== 'overview' ? `/${tab}` : ''}`,
  dataSources: '/data-sources',
  dataSource: (id: string, tab?: DataSourceTab) =>
    `/data-sources/${encodeURIComponent(id)}${tab && tab !== 'runs' ? `/${tab}` : ''}`,
  fieldMappings: '/field-mappings',
  /** Field Mappings with a source chosen in the picker (remembered in the URL). */
  fieldMappingsFor: (sourceId: string) => `/field-mappings?${new URLSearchParams({ source: sourceId }).toString()}`,
  documentRequests: '/document-requests',
  documentRequest: (id: string) => `/document-requests/${encodeURIComponent(id)}`,
  contentRules: '/content-rules',
  content: (type: ContentType) => `/content/${type}`,
  contentItem: (type: ContentType, id: string) => `/content/${type}/${encodeURIComponent(id)}`,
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
  report: (code: string) => `/reports/${encodeURIComponent(code)}`,
  reportBuilder: '/report-builder',
  savedReport: (id: string) => `/report-builder/${encodeURIComponent(id)}`,
  savedViews: '/saved-views',
  users: '/admin/users',
  roles: '/admin/roles',
  audit: '/admin/audit',
  demoOutbox: '/demo/outbox',
  demoReset: '/demo/reset',
} as const;

export type { ContentType };
export type StudentTab =
  'profile' | 'offers' | 'claims' | 'linking' | 'guardians' | 'tasks' | 'messages' | 'notifications' | 'corrections' | 'history';
export type OfferFileTab = 'overview' | 'rows' | 'errors' | 'offers' | 'history';
export type DeliveryTab = 'overview' | 'payload' | 'attempts' | 'history';
export type DataSourceTab = 'runs' | 'mappings';
export type TemplateTab = 'build' | 'preview' | 'versions' | 'history';
export type RulesPage = 'settings' | 'field-policies' | 'identity-questions' | 'task-templates';
/** The Rules pages that are reference data sets on the API (`/console/reference/{set}`, Program Administrators only). */
export type RuleSet = Exclude<RulesPage, 'settings'>;
export type ReferenceSet =
  'institutions' | 'programs' | 'terms' | 'high-schools' | 'interest-areas' | 'lookup-categories' | 'lookups' | 'channels';

/** Where "Search students" sends staff: the Students grid with the quick search set. */
export const studentSearchPath = (query: string) => `${paths.students}?${new URLSearchParams({ q: query }).toString()}`;
