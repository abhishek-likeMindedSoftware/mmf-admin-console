import type { LazyRouteFunction, RouteObject } from 'react-router';
import type { Access } from '@/auth/permissions';
import { contentRulesHub, hubAccess } from '@/features/hubs/hubs';
import { lazyPage } from './lazyPage';

export type Milestone = 'C1' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8' | 'C8a' | 'C9' | 'C10';

/**
 * A console page behind the signed-in shell (DHE_CONSOLE_PLAN.md section 7.5). A page that is not built yet has no
 * `lazy` and shows which milestone (section 12) delivers it; adding the page means adding `lazy` here, nothing else.
 * Titles are the page names in the customer design (title case), the same as the side menu.
 */
export interface FeatureRoute {
  paths: string[];
  title: string;
  permission: Access;
  milestone: Milestone;
  demoOnly?: boolean;
  lazy?: LazyRouteFunction<RouteObject>;
}

export const featureRoutes: FeatureRoute[] = [
  {
    paths: ['/'],
    title: 'Overview',
    permission: 'overview.view',
    milestone: 'C10',
    lazy: lazyPage(
      () => import('@/features/overview/OverviewPage'),
      (m) => m.OverviewPage,
    ),
  },
  {
    paths: ['/work-queue'],
    title: 'Work Queue',
    permission: 'workQueue.view',
    milestone: 'C3',
    lazy: lazyPage(
      () => import('@/features/work-queue/WorkQueuePage'),
      (m) => m.WorkQueuePage,
    ),
  },
  {
    paths: ['/work-queue/:id'],
    title: 'Work Queue',
    permission: 'workQueue.view',
    milestone: 'C3',
    lazy: lazyPage(
      () => import('@/features/work-queue/WorkItemPage'),
      (m) => m.WorkItemPage,
    ),
  },

  // Admissions Data
  {
    paths: ['/data-sources'],
    title: 'Data Sources',
    permission: 'offerFiles.manage',
    milestone: 'C7',
    lazy: lazyPage(
      () => import('@/features/data-sources/DataSourcesPage'),
      (m) => m.DataSourcesPage,
    ),
  },
  {
    paths: ['/data-sources/:id/:tab?'],
    title: 'Data Sources',
    permission: 'offerFiles.manage',
    milestone: 'C7',
    lazy: lazyPage(
      () => import('@/features/data-sources/DataSourcePage'),
      (m) => m.DataSourcePage,
    ),
  },
  {
    paths: ['/offer-files'],
    title: 'Offer Files',
    permission: 'offerFiles.manage',
    milestone: 'C5',
    lazy: lazyPage(
      () => import('@/features/offer-files/OfferFilesPage'),
      (m) => m.OfferFilesPage,
    ),
  },
  {
    paths: ['/offer-files/:id/:tab?'],
    title: 'Offer Files',
    permission: 'offerFiles.manage',
    milestone: 'C5',
    lazy: lazyPage(
      () => import('@/features/offer-files/OfferFilePage'),
      (m) => m.OfferFilePage,
    ),
  },
  {
    paths: ['/field-mappings'],
    title: 'Field Mappings',
    permission: 'offerFiles.manage',
    milestone: 'C7',
    lazy: lazyPage(
      () => import('@/features/data-sources/FieldMappingsPage'),
      (m) => m.FieldMappingsPage,
    ),
  },
  {
    paths: ['/offers'],
    title: 'Offers',
    permission: 'students.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/offers/OffersPage'),
      (m) => m.OffersPage,
    ),
  },
  {
    paths: ['/offers/:id'],
    title: 'Offers',
    permission: 'students.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/offers/OfferPage'),
      (m) => m.OfferPage,
    ),
  },
  {
    paths: ['/messages', '/messages/:id'],
    title: 'Messages',
    permission: 'deliveries.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/messages/MessagesPage'),
      (m) => m.MessagesPage,
    ),
  },
  {
    paths: ['/claims'],
    title: 'Claims',
    permission: 'deliveries.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/claims/ClaimsPage'),
      (m) => m.ClaimsPage,
    ),
  },
  {
    paths: ['/claims/:id'],
    title: 'Claim',
    permission: 'deliveries.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/claims/ClaimPage'),
      (m) => m.ClaimPage,
    ),
  },

  // Students
  {
    paths: ['/students'],
    title: 'Students & Profiles',
    permission: 'students.view',
    milestone: 'C4',
    lazy: lazyPage(
      () => import('@/features/students/StudentsPage'),
      (m) => m.StudentsPage,
    ),
  },
  {
    paths: ['/students/:id/:tab?'],
    title: 'Students & Profiles',
    permission: 'students.view',
    milestone: 'C4',
    lazy: lazyPage(
      () => import('@/features/students/Student360Page'),
      (m) => m.Student360Page,
    ),
  },
  {
    paths: ['/corrections'],
    title: 'Profile Corrections',
    permission: 'workQueue.view',
    milestone: 'C4',
    lazy: lazyPage(
      () => import('@/features/corrections/CorrectionsPage'),
      (m) => m.CorrectionsPage,
    ),
  },

  // Institutions and Exchange (Institutions is the reference set below)
  {
    paths: ['/deliveries'],
    title: 'Deliveries',
    permission: 'deliveries.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/deliveries/DeliveriesPage'),
      (m) => m.DeliveriesPage,
    ),
  },
  {
    paths: ['/deliveries/:id/:tab?'],
    title: 'Deliveries',
    permission: 'deliveries.view',
    milestone: 'C6',
    lazy: lazyPage(
      () => import('@/features/deliveries/DeliveryPage'),
      (m) => m.DeliveryPage,
    ),
  },
  {
    paths: ['/document-requests'],
    title: 'Document Requests',
    permission: 'documentRequests.manage',
    milestone: 'C7',
    lazy: lazyPage(
      () => import('@/features/document-requests/DocumentRequestsPage'),
      (m) => m.DocumentRequestsPage,
    ),
  },
  {
    // Read-only staff open a request from Student 360 (Tasks and documents) without the menu item.
    paths: ['/document-requests/:id'],
    title: 'Document Requests',
    permission: ['documentRequests.manage', 'students.view'],
    milestone: 'C7',
    lazy: lazyPage(
      () => import('@/features/document-requests/DocumentRequestPage'),
      (m) => m.DocumentRequestPage,
    ),
  },

  // Configuration
  {
    paths: ['/reference'],
    title: 'Reference Data',
    permission: 'reference.view',
    milestone: 'C1',
    lazy: lazyPage(
      () => import('@/features/hubs/ReferenceDataPage'),
      (m) => m.ReferenceDataPage,
    ),
  },
  {
    paths: ['/reference/:set'],
    title: 'Reference Data',
    permission: 'reference.view',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/reference/ReferenceSetPage'),
      (m) => m.ReferenceSetPage,
    ),
  },
  {
    // A static segment outranks `/reference/:set`, so this is the Institution detail page, not a set.
    paths: ['/reference/institutions/:id/:tab?'],
    title: 'Institutions',
    permission: 'reference.view',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/institutions/InstitutionPage'),
      (m) => m.InstitutionPage,
    ),
  },
  {
    paths: ['/content-rules'],
    title: 'Content & Rules',
    permission: hubAccess(contentRulesHub),
    milestone: 'C1',
    lazy: lazyPage(
      () => import('@/features/hubs/ContentRulesPage'),
      (m) => m.ContentRulesPage,
    ),
  },
  {
    paths: ['/content/:type'],
    title: 'Content',
    permission: 'content.view',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/content/ContentListPage'),
      (m) => m.ContentListPage,
    ),
  },
  {
    paths: ['/content/:type/:id'],
    title: 'Content',
    permission: 'content.view',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/content/ContentEditorPage'),
      (m) => m.ContentEditorPage,
    ),
  },
  {
    paths: ['/document-templates'],
    title: 'Document Templates',
    permission: 'content.view',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/document-templates/DocumentTemplatesPage'),
      (m) => m.DocumentTemplatesPage,
    ),
  },
  {
    paths: ['/rules/settings'],
    title: 'Program Settings',
    permission: 'rules.manage',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/rules/ProgramSettingsPage'),
      (m) => m.ProgramSettingsPage,
    ),
  },
  {
    paths: ['/rules/:page'],
    title: 'Rules',
    permission: 'rules.manage',
    milestone: 'C8',
    lazy: lazyPage(
      () => import('@/features/rules/RulesSetPage'),
      (m) => m.RulesSetPage,
    ),
  },
  {
    paths: ['/claim-forms'],
    title: 'Our Claim Questions',
    permission: 'profileTemplates.view',
    milestone: 'C8a',
    lazy: lazyPage(
      () => import('@/features/claim-forms/ClaimFormsPage'),
      (m) => m.ClaimFormsPage,
    ),
  },
  {
    paths: ['/profile-templates'],
    title: 'Profile Templates',
    permission: 'profileTemplates.view',
    milestone: 'C8a',
    lazy: lazyPage(
      () => import('@/features/profile-templates/ProfileTemplatesPage'),
      (m) => m.ProfileTemplatesPage,
    ),
  },
  {
    paths: ['/profile-templates/:id/:tab?'],
    title: 'Template Builder',
    permission: 'profileTemplates.view',
    milestone: 'C8a',
    lazy: lazyPage(
      () => import('@/features/profile-templates/TemplateBuilderPage'),
      (m) => m.TemplateBuilderPage,
    ),
  },
  {
    paths: ['/profile-sections'],
    title: 'Section Library',
    permission: 'profileLibrary.view',
    milestone: 'C8a',
    lazy: lazyPage(
      () => import('@/features/profile-templates/SectionLibraryPage'),
      (m) => m.SectionLibraryPage,
    ),
  },
  {
    paths: ['/profile-questions'],
    title: 'Question Bank',
    permission: 'profileLibrary.view',
    milestone: 'C8a',
    lazy: lazyPage(
      () => import('@/features/profile-templates/QuestionBankPage'),
      (m) => m.QuestionBankPage,
    ),
  },

  // Reports
  {
    paths: ['/reports'],
    title: 'Reports',
    permission: 'reports.view',
    milestone: 'C10',
    lazy: lazyPage(
      () => import('@/features/reports/ReportsPage'),
      (m) => m.ReportsPage,
    ),
  },
  {
    paths: ['/reports/:code'],
    title: 'Reports',
    permission: 'reports.view',
    milestone: 'C10',
    lazy: lazyPage(
      () => import('@/features/reports/ReportPage'),
      (m) => m.ReportPage,
    ),
  },
  {
    paths: ['/report-builder', '/report-builder/:savedReportId'],
    title: 'Report Builder',
    permission: 'reports.view',
    milestone: 'C10',
    lazy: lazyPage(
      () => import('@/features/reports/ReportBuilderPage'),
      (m) => m.ReportBuilderPage,
    ),
  },
  { paths: ['/saved-views'], title: 'Saved Views', permission: 'reports.view', milestone: 'C10' },

  // Security
  {
    paths: ['/admin/users'],
    title: 'Users',
    permission: 'users.manage',
    milestone: 'C9',
    lazy: lazyPage(
      () => import('@/features/admin/UsersPage'),
      (m) => m.UsersPage,
    ),
  },
  {
    paths: ['/admin/roles'],
    title: 'Roles',
    permission: ['users.manage', 'roles.manage'],
    milestone: 'C9',
    lazy: lazyPage(
      () => import('@/features/admin/RolesPage'),
      (m) => m.RolesPage,
    ),
  },
  {
    paths: ['/admin/audit'],
    title: 'Audit Log',
    permission: 'audit.view',
    milestone: 'C9',
    lazy: lazyPage(
      () => import('@/features/admin/AuditLogPage'),
      (m) => m.AuditLogPage,
    ),
  },

  // Demo
  {
    paths: ['/demo/outbox'],
    title: 'Outbox',
    permission: 'demo.outbox',
    milestone: 'C9',
    demoOnly: true,
    lazy: lazyPage(
      () => import('@/features/demo/OutboxPage'),
      (m) => m.OutboxPage,
    ),
  },
  {
    paths: ['/demo/reset'],
    title: 'Reset Demo',
    permission: 'demo.reset',
    milestone: 'C9',
    demoOnly: true,
    lazy: lazyPage(
      () => import('@/features/demo/ResetDemoPage'),
      (m) => m.ResetDemoPage,
    ),
  },
];
