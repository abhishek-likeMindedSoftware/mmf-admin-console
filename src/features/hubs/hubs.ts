import { paths } from '@/app/paths';
import type { Permission } from '@/auth/permissions';

/** A page a hub links to. A role sees only the links it can open. */
export interface HubLink {
  label: string;
  to: string;
  /** A Bootstrap Icons class. */
  icon: string;
  description: string;
  permission: Permission;
}

export interface HubSection {
  title: string;
  description: string;
  links: HubLink[];
}

/** `/content-rules`: the "Content & Rules" item in the side menu (DHE_CONSOLE_PLAN.md section 7.2). */
export const contentRulesHub: HubSection[] = [
  {
    title: 'Content',
    description: 'What students and guardians read in the portal, and the emails and letters the program sends.',
    links: [
      {
        label: 'Content Blocks',
        to: paths.content('blocks'),
        icon: 'bi-card-text',
        description: 'Page text in the portal, in each language.',
        permission: 'content.view',
      },
      {
        label: 'Acknowledgments',
        to: paths.content('acknowledgments'),
        icon: 'bi-check2-square',
        description: 'Statements a student accepts when they claim a spot.',
        permission: 'content.view',
      },
      {
        label: 'Consents',
        to: paths.content('consents'),
        icon: 'bi-shield-check',
        description: 'Consent text, who it applies to, and whether it is for students under 18 only.',
        permission: 'content.view',
      },
      {
        label: 'Email Templates',
        to: paths.content('email-templates'),
        icon: 'bi-envelope',
        description: 'The subject and body of each email the program sends.',
        permission: 'content.view',
      },
      {
        label: 'Document Templates',
        to: paths.documentTemplates,
        icon: 'bi-file-earmark-word',
        description: 'Word templates for letters and PDFs, with their placeholders.',
        permission: 'content.view',
      },
    ],
  },
  {
    title: 'Rules',
    description: 'How linking, profiles and checklists work.',
    links: [
      {
        label: 'Field Policies',
        to: paths.rules('field-policies'),
        icon: 'bi-ui-checks',
        description: 'Which profile fields students can see and change.',
        permission: 'rules.manage',
      },
      {
        label: 'Identity Questions',
        to: paths.rules('identity-questions'),
        icon: 'bi-question-circle',
        description: 'The questions students answer to link their account to their record.',
        permission: 'rules.manage',
      },
      {
        label: 'Task Templates',
        to: paths.rules('task-templates'),
        icon: 'bi-list-check',
        description: 'The checklist tasks students get, and when they are due.',
        permission: 'rules.manage',
      },
    ],
  },
  {
    title: 'Profile templates',
    description: 'The student profile, guardian details and college claim questions.',
    links: [
      {
        label: 'Profile Templates',
        to: paths.profileTemplates,
        icon: 'bi-layout-text-window',
        description: 'Each form and its versions: build, preview and publish.',
        permission: 'profileTemplates.view',
      },
      {
        label: 'Section Library',
        to: paths.profileSections,
        icon: 'bi-collection',
        description: 'Sections that templates share.',
        permission: 'profileLibrary.view',
      },
      {
        label: 'Question Bank',
        to: paths.profileQuestions,
        icon: 'bi-patch-question',
        description: 'Questions that templates share, with their answer types and choices.',
        permission: 'profileLibrary.view',
      },
    ],
  },
];

/** `/reference`: the "Reference Data" item in the side menu. */
export const referenceDataHub: HubSection[] = [
  {
    title: 'Reference sets',
    description: 'Lists the rest of the program uses. Records are switched off with Active, never deleted.',
    links: [
      {
        label: 'Institutions',
        to: paths.reference('institutions'),
        icon: 'bi-bank',
        description: 'Colleges, with their programs and delivery channels.',
        permission: 'reference.view',
      },
      {
        label: 'Programs',
        to: paths.reference('programs'),
        icon: 'bi-mortarboard',
        description: 'The programs each college offers.',
        permission: 'reference.view',
      },
      {
        label: 'Terms',
        to: paths.reference('terms'),
        icon: 'bi-calendar3',
        description: 'Admission terms, such as Fall 2027.',
        permission: 'reference.view',
      },
      {
        label: 'High Schools',
        to: paths.reference('high-schools'),
        icon: 'bi-buildings',
        description: 'Massachusetts high schools.',
        permission: 'reference.view',
      },
      {
        label: 'Interest Areas',
        to: paths.reference('interest-areas'),
        icon: 'bi-tags',
        description: 'Areas of study students can choose.',
        permission: 'reference.view',
      },
      {
        label: 'Lookup Categories',
        to: paths.reference('lookup-categories'),
        icon: 'bi-card-list',
        description: 'The pick lists themselves. Add a new list here before adding its values.',
        permission: 'reference.view',
      },
      {
        label: 'Lookups',
        to: paths.reference('lookups'),
        icon: 'bi-list-ul',
        description: 'The values in each pick list, used by profile questions and forms.',
        permission: 'reference.view',
      },
      {
        label: 'Channels',
        to: paths.reference('channels'),
        icon: 'bi-diagram-3',
        description: 'How deliveries reach each college. Secrets are kept in the key vault and named here only.',
        permission: 'reference.view',
      },
    ],
  },
];

/** Every permission a hub's links need: holding any one of them opens the hub. */
export const hubAccess = (sections: readonly HubSection[]): Permission[] => [
  ...new Set(sections.flatMap((section) => section.links.map((link) => link.permission))),
];
