import { http } from 'msw';
import type {
  ActionStateDto,
  AuditEntryDto,
  FormLanguage,
  PreviewCheckRequest,
  StudentRef,
  GridResult,
  ProfileQuestionAdminDto,
  ProfileSectionAdminDto,
  ProfileTemplateDetailDto,
  ProfileTemplateProblemDto,
  ProfileTemplateRowDto,
  ReasonRequest,
  SaveProfileQuestionRequest,
  SaveProfileSectionRequest,
  SaveProfileTemplateRequest,
} from '@mmf/shared';
import { calculationReferences, checkForm, easternToday, normalizeConfig, validateConfig } from '@mmf/shared';
import { ProfileRoutes } from '@/api/routes';
import { db, saveDb } from '../db';
import type { MockProfileQuestion, MockProfileSection, MockProfileTemplate } from '../fixtures/profiles';
import { choiceCategoryFixtures, termFixtures } from '../fixtures/profiles';
import { institutionFixtures } from '../fixtures/roles';
import type { MockUser } from '../fixtures/staff';
import { auditWriter } from '../audit';
import { api, fail, ok, permissionsOf, requirePermission, simulateNetwork } from '../http';
import { buildProfileForm } from '../profileForm';
import { gridExport, gridPage, gridValues, type MockGridDef } from '../grid';

// The API's rules for profile templates (03-business-rules.md section 2.1) and its field limits (02-data-model 12).
const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
const CODE_MAX = 40;
const KEY_MAX = 60;
const NAME_MAX = 150;
const LABEL_MAX = 200;
const TEXT_MAX = 500;
const PLACEHOLDER_MAX = 100;
const MAX_ENTRIES_LIMIT = 20;
const REASON_MIN = 10;
const REASON_MAX = 500;
const CHOICE_TYPES = new Set(['SingleChoice', 'MultiChoice', 'Ranking']);

const validReason = (reason: string | undefined) =>
  !!reason && reason.trim().length >= REASON_MIN && reason.trim().length <= REASON_MAX;

const grid = <T>(items: T[]): GridResult<T> => ({
  items,
  page: 1,
  pageSize: items.length,
  totalCount: items.length,
  groups: null,
});

const canEdit = (user: MockUser) => permissionsOf(user).includes('profileTemplates.edit');

const sectionById = (id: string) => db().profileSections.find((item) => item.id === id);
const questionById = (id: string) => db().profileQuestions.find((item) => item.id === id);
const subSectionsOf = (id: string) =>
  db()
    .profileSections.filter((item) => item.parentSectionId === id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

/** A template's sections in form order: each top-level section followed by its sub-sections. */
const sectionsInOrder = (template: MockProfileTemplate): MockProfileSection[] =>
  template.sectionIds.flatMap((id) => {
    const top = sectionById(id);
    return top ? [top, ...subSectionsOf(id)] : [];
  });

const activeQuestionsOf = (section: MockProfileSection) =>
  section.questions
    .filter((placement) => placement.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((placement) => questionById(placement.questionId))
    .filter((item): item is MockProfileQuestion => !!item && item.isActive);

const toSectionDto = (section: MockProfileSection): ProfileSectionAdminDto => ({
  ...section,
  subSectionIds: subSectionsOf(section.id).map((item) => item.id),
  usedInTemplates: db()
    .profileTemplates.filter((template) => template.sectionIds.includes(section.parentSectionId ?? section.id))
    .map(({ id, code, version, status }) => ({ id, code, version, status })),
});

const toQuestionDto = (question: MockProfileQuestion): ProfileQuestionAdminDto => ({
  ...question,
  usedInSections: db()
    .profileSections.filter((section) => section.questions.some((placement) => placement.questionId === question.id))
    .map(({ id, sectionKey }) => ({ id, sectionKey })),
});

const toRowDto = (template: MockProfileTemplate): ProfileTemplateRowDto => {
  const sections = sectionsInOrder(template);
  return {
    id: template.id,
    code: template.code,
    name: template.name,
    purpose: template.purpose,
    audience: template.audience,
    termCode: template.termCode,
    institutionCode: template.institutionCode,
    version: template.version,
    status: template.status,
    sectionCount: sections.length,
    questionCount: sections.reduce((total, section) => total + activeQuestionsOf(section).length, 0),
    submissionCount: template.submissionCount,
    publishedAt: template.publishedAt,
    publishedBy: template.publishedBy,
  };
};

const draftOf = (code: string) => db().profileTemplates.find((item) => item.code === code && item.status === 'Draft');

function actionsFor(template: MockProfileTemplate, user: MockUser): ActionStateDto[] {
  const editor = canEdit(user);
  const isDraft = template.status === 'Draft';
  const noEditor = editor ? null : 'Only a Program Administrator can change templates.';
  const draft = draftOf(template.code);
  return [
    {
      action: 'Edit',
      allowed: editor && isDraft,
      reason: noEditor ?? (isDraft ? null : 'Create a new version first.'),
    },
    {
      action: 'NewVersion',
      allowed: editor && !draft,
      reason: noEditor ?? (draft ? `Version ${String(draft.version)} is already a draft.` : null),
    },
    {
      action: 'Publish',
      allowed: editor && isDraft,
      reason: noEditor ?? (isDraft ? null : 'Only a draft can be published.'),
    },
    {
      action: 'Retire',
      allowed: editor && template.status === 'Published',
      reason: noEditor ?? (template.status === 'Published' ? null : 'Only the published version can be retired.'),
    },
  ];
}

const toDetailDto = (template: MockProfileTemplate, user: MockUser): ProfileTemplateDetailDto => {
  const sections = sectionsInOrder(template);
  const questionIds = new Set(
    sections.flatMap((section) => section.questions.map((placement) => placement.questionId)),
  );
  return {
    ...toRowDto(template),
    description: template.description,
    sections: template.sectionIds.map((sectionId, index) => ({ sectionId, sortOrder: index + 1 })),
    library: {
      sections: sections.map(toSectionDto),
      questions: db()
        .profileQuestions.filter((item) => questionIds.has(item.id))
        .map(toQuestionDto),
    },
    otherVersions: db()
      .profileTemplates.filter((item) => item.code === template.code && item.id !== template.id)
      .sort((a, b) => b.version - a.version)
      .map(({ id, version, status }) => ({ id, version, status })),
    actions: actionsFor(template, user),
  };
};

/** Institution users see only the Published claim questions for their own college; anything else is 404. */
const visibleTo = (user: MockUser) => (template: MockProfileTemplate) =>
  !user.institution ||
  (template.purpose === 'ClaimQuestions' &&
    template.status === 'Published' &&
    template.institutionCode === user.institution.code);

/** Everything publishing checks (business rules 2.1, "Publish validates the whole template"). */
function problemsOf(template: MockProfileTemplate): ProfileTemplateProblemDto[] {
  const problems: ProfileTemplateProblemDto[] = [];
  const add = (message: string, sectionKey: string | null = null, questionKey: string | null = null) =>
    problems.push({ sectionKey, questionKey, message });
  const sections = sectionsInOrder(template);
  if (sections.length === 0) add('Add at least one section.');

  const keysSoFar = new Set<string>();
  const checkRules = (
    rules: MockProfileSection['rules'],
    where: string,
    sectionKey: string,
    questionKey: string | null,
  ) => {
    for (const group of [rules?.showWhen, rules?.requireWhen]) {
      for (const condition of group?.conditions ?? []) {
        if (!condition.fact.startsWith('answer:')) continue;
        const key = condition.fact.slice('answer:'.length);
        if (!keysSoFar.has(key))
          add(`${where} has a rule on "${key}", which is not a question placed earlier.`, sectionKey, questionKey);
      }
    }
  };

  let visibleQuestions = 0;
  for (const section of sections) {
    if (!section.isActive)
      add(`Section "${section.title}" is turned off. Remove it or turn it back on.`, section.sectionKey);
    checkRules(section.rules, `Section "${section.title}"`, section.sectionKey, null);
    const placements = section.questions
      .filter((placement) => placement.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    for (const placement of placements) {
      const item = questionById(placement.questionId);
      if (!item) continue;
      const where = `"${item.label}" in ${section.title}`;
      if (!item.isActive) add(`${where} is turned off.`, section.sectionKey, item.questionKey);
      if (item.fieldType !== 'Content') visibleQuestions += 1;
      if (CHOICE_TYPES.has(item.fieldType)) {
        const category = choiceCategoryFixtures.find((candidate) => candidate.code === item.choiceCategory);
        if (!category || category.choices.length === 0)
          add(`${where} has no choices to pick from.`, section.sectionKey, item.questionKey);
      }
      if (item.boundField && template.purpose === 'ClaimQuestions') {
        add(
          `${where} reads the student record, which claim questions cannot do.`,
          section.sectionKey,
          item.questionKey,
        );
      }
      if (item.boundField && section.isRepeatable) {
        add(
          `${where} reads the student record, which a repeating section cannot do.`,
          section.sectionKey,
          item.questionKey,
        );
      }
      if (item.fieldType === 'File' && (template.audience === 'Guardian' || section.isRepeatable)) {
        add(
          `${where} is a file upload, which guardian templates and repeating sections cannot have.`,
          section.sectionKey,
          item.questionKey,
        );
      }
      if (item.fieldType === 'Reference' && !keysSoFar.has(item.config.referenceKey ?? '')) {
        add(
          `${where} repeats "${item.config.referenceKey ?? ''}", which is not a question placed earlier.`,
          section.sectionKey,
          item.questionKey,
        );
      }
      if (item.fieldType === 'Calculation') {
        const missing = calculationReferences(item.config.expression ?? '').filter(
          (name) => !name.includes('.') && !keysSoFar.has(name),
        );
        if (missing.length) {
          add(
            `${where} uses ${missing.map((name) => `{${name}}`).join(', ')}, which is not a question placed earlier.`,
            section.sectionKey,
            item.questionKey,
          );
        }
      }
      checkRules(placement.rules, where, section.sectionKey, item.questionKey);
      keysSoFar.add(item.questionKey);
    }
  }
  if (sections.length > 0 && visibleQuestions === 0) add('Add at least one question.');
  return problems;
}

function checkTemplate(body: SaveProfileTemplateRequest): Response | null {
  if (!body.name.trim() || body.name.trim().length > NAME_MAX) {
    return fail(400, 'VALIDATION_FAILED', `Enter a name of ${String(NAME_MAX)} characters or fewer.`);
  }
  if (body.purpose === 'ClaimQuestions' && body.audience !== 'Student') {
    return fail(400, 'VALIDATION_FAILED', 'Claim questions are always for students.');
  }
  if (body.institutionCode && body.purpose !== 'ClaimQuestions') {
    return fail(400, 'VALIDATION_FAILED', 'Only claim questions can be for one college.');
  }
  if (body.institutionCode && !institutionFixtures.some((item) => item.code === body.institutionCode)) {
    return fail(400, 'VALIDATION_FAILED', 'Unknown college.');
  }
  if (body.termCode && !termFixtures.some((item) => item.code === body.termCode)) {
    return fail(400, 'VALIDATION_FAILED', 'Unknown term.');
  }
  const unique = new Set(body.sectionIds);
  const valid = body.sectionIds.every((id) => {
    const item = sectionById(id);
    return !!item && item.parentSectionId === null;
  });
  if (unique.size !== body.sectionIds.length || !valid) {
    return fail(400, 'VALIDATION_FAILED', 'Place each top-level section once.');
  }
  return null;
}

function checkSection(body: SaveProfileSectionRequest, editing: MockProfileSection | null): Response | null {
  const { item } = body;
  if (!KEY_PATTERN.test(item.sectionKey) || item.sectionKey.length > KEY_MAX) {
    return fail(400, 'VALIDATION_FAILED', 'Use lowercase letters, numbers and underscores for the key.');
  }
  if (editing && editing.sectionKey !== item.sectionKey) {
    return fail(400, 'VALIDATION_FAILED', 'A section key cannot change.');
  }
  if (!editing && db().profileSections.some((section) => section.sectionKey === item.sectionKey)) {
    return fail(409, 'PROFILE_KEY_TAKEN', 'That key is already used.');
  }
  if (!item.title.trim() || item.title.trim().length > NAME_MAX) {
    return fail(400, 'VALIDATION_FAILED', `Enter a title of ${String(NAME_MAX)} characters or fewer.`);
  }
  if ((item.description ?? '').length > TEXT_MAX) return fail(400, 'VALIDATION_FAILED', 'The description is too long.');
  if (item.parentSectionId) {
    const parent = sectionById(item.parentSectionId);
    if (!parent) return fail(400, 'VALIDATION_FAILED', 'Unknown parent section.');
    if (parent.parentSectionId) return fail(400, 'PROFILE_SECTION_TOO_DEEP', 'Sections nest one level only.');
  }
  if (editing?.parentSectionId !== undefined && editing.parentSectionId !== item.parentSectionId) {
    return fail(400, 'VALIDATION_FAILED', 'A section cannot move to another parent.');
  }
  if (item.isRepeatable) {
    const min = item.minEntries ?? 1;
    const max = item.maxEntries ?? MAX_ENTRIES_LIMIT;
    if (min < 0 || max < 1 || max > MAX_ENTRIES_LIMIT || min > max) {
      return fail(
        400,
        'VALIDATION_FAILED',
        `Entries must be between 0 and ${String(MAX_ENTRIES_LIMIT)}, minimum first.`,
      );
    }
  }
  const ids = item.questions.map((placement) => placement.questionId);
  if (new Set(ids).size !== ids.length || !ids.every((id) => !!questionById(id))) {
    return fail(400, 'VALIDATION_FAILED', 'Place each question once.');
  }
  if (
    item.isRepeatable &&
    ids.some((id) => {
      const placed = questionById(id);
      return !!placed && (!!placed.boundField || placed.fieldType === 'File');
    })
  ) {
    return fail(400, 'VALIDATION_FAILED', 'A repeating section cannot hold record fields or file uploads.');
  }
  const inPublished = editing ? toSectionDto(editing).usedInTemplates.some((use) => use.status === 'Published') : false;
  if (editing?.isActive && !item.isActive && inPublished) {
    return fail(
      409,
      'PROFILE_QUESTION_IN_USE',
      'This section is in a published template. Remove it in a new version first.',
    );
  }
  if (!validReason(body.reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
  return null;
}

function checkQuestion(body: SaveProfileQuestionRequest, editing: MockProfileQuestion | null): Response | null {
  const { item } = body;
  if (editing && editing.answerCount > 0) {
    const locked =
      editing.questionKey !== item.questionKey ||
      editing.fieldType !== item.fieldType ||
      editing.choiceCategory !== item.choiceCategory;
    if (locked) {
      return fail(
        409,
        'PROFILE_QUESTION_IN_USE',
        'This question has answers, so its key, type and choices cannot change.',
      );
    }
  }
  if (editing?.isActive && !item.isActive && inPublishedTemplate(editing.id)) {
    return fail(
      409,
      'PROFILE_QUESTION_IN_USE',
      'This question is in a published template. Remove it in a new version first.',
    );
  }
  if (!KEY_PATTERN.test(item.questionKey) || item.questionKey.length > KEY_MAX) {
    return fail(400, 'VALIDATION_FAILED', 'Use lowercase letters, numbers and underscores for the key.');
  }
  if (db().profileQuestions.some((existing) => existing !== editing && existing.questionKey === item.questionKey)) {
    return fail(409, 'PROFILE_KEY_TAKEN', 'That key is already used.');
  }
  if (!item.label.trim() || item.label.trim().length > LABEL_MAX) {
    return fail(400, 'VALIDATION_FAILED', `Enter a question of ${String(LABEL_MAX)} characters or fewer.`);
  }
  if ((item.helpText ?? '').length > TEXT_MAX || (item.placeholder ?? '').length > PLACEHOLDER_MAX) {
    return fail(400, 'VALIDATION_FAILED', 'The help text or placeholder is too long.');
  }
  const needsChoices = CHOICE_TYPES.has(item.fieldType);
  if (needsChoices !== !!item.choiceCategory) {
    return fail(
      400,
      'VALIDATION_FAILED',
      needsChoices ? 'Choose the list of choices.' : 'Only choice questions have choices.',
    );
  }
  if (item.choiceCategory && !choiceCategoryFixtures.some((category) => category.code === item.choiceCategory)) {
    return fail(400, 'VALIDATION_FAILED', 'Unknown list of choices.');
  }
  // The settings, as the API checks them (profile-question-types.md section 2).
  const configErrors = validateConfig(item.fieldType, item.config, {
    questionKey: item.questionKey,
    choiceCodes:
      choiceCategoryFixtures.find((category) => category.code === item.choiceCategory)?.choices.map((c) => c.code) ??
      null,
    questions: db().profileQuestions.filter((existing) => existing !== editing),
  });
  const firstError = Object.values(configErrors)[0];
  if (firstError) {
    const errors = Object.fromEntries(Object.entries(configErrors).map(([key, message]) => [key, [message]]));
    return fail(400, 'VALIDATION_FAILED', firstError, { errors });
  }
  if (!validReason(body.reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
  return null;
}

const nextId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

const sameScope = (a: MockProfileTemplate, b: MockProfileTemplate) =>
  a.purpose === b.purpose &&
  a.audience === b.audience &&
  a.termCode === b.termCode &&
  a.institutionCode === b.institutionCode;

const STUDENT_LOOKUP_MAX = 10;
const HISTORY_MAX = 200;
const FORM_LANGUAGES: FormLanguage[] = ['en', 'es', 'zh', 'ar', 'ru'];

const sectionKeys = (ids: string[]) => ids.map((id) => sectionById(id)?.sectionKey ?? id);

/** True when a section placing the question is in a Published template. */
const inPublishedTemplate = (questionId: string) =>
  db()
    .profileSections.filter((section) =>
      section.questions.some((placement) => placement.questionId === questionId && placement.isActive),
    )
    .some((section) => toSectionDto(section).usedInTemplates.some((use) => use.status === 'Published'));

/** One audit row per changed field, as the API's SaveChanges hook writes them. */
function writeChanges<T extends object>(
  write: ReturnType<typeof auditWriter>,
  entityName: string,
  entityId: string,
  before: T,
  after: T,
  fields: (keyof T & string)[],
) {
  for (const field of fields) {
    if (JSON.stringify(before[field]) !== JSON.stringify(after[field])) {
      write(`${entityName}.Updated`, entityName, entityId, { field, from: before[field], to: after[field] });
    }
  }
}

/** Every version of the template's code, and the sections and questions it places, newest first. */
function historyOf(template: MockProfileTemplate): AuditEntryDto[] {
  const ids = new Set<string>(
    db()
      .profileTemplates.filter((item) => item.code === template.code)
      .map((item) => item.id),
  );
  for (const section of sectionsInOrder(template)) {
    ids.add(section.id);
    for (const placement of section.questions) ids.add(placement.questionId);
  }
  return db()
    .audit.filter((entry) => ids.has(entry.entityId))
    .reverse()
    .slice(0, HISTORY_MAX);
}

/** The Profile Templates grid (plan 8.1): the same fields, search and default order as the API's grid source. */
const templateGrid: MockGridDef<ProfileTemplateRowDto> = {
  name: 'profile-templates',
  key: (row) => row.id,
  columns: {
    name: { get: (row) => row.name, type: 'text' },
    code: { get: (row) => row.code, type: 'text' },
    purpose: { get: (row) => row.purpose, type: 'enum' },
    audience: { get: (row) => row.audience, type: 'enum' },
    termCode: { get: (row) => row.termCode, type: 'text' },
    institutionCode: { get: (row) => row.institutionCode, type: 'text' },
    version: { get: (row) => row.version, type: 'number' },
    status: { get: (row) => row.status, type: 'enum' },
    sectionCount: { get: (row) => row.sectionCount, type: 'number' },
    questionCount: { get: (row) => row.questionCount, type: 'number' },
    submissionCount: { get: (row) => row.submissionCount, type: 'number' },
    publishedAt: { get: (row) => row.publishedAt, type: 'date' },
  },
  searchFields: ['name', 'code'],
  defaultSort: [
    { field: 'code', desc: false },
    { field: 'version', desc: true },
  ],
};

const TEMPLATE_EXPORT_HEADERS: Record<string, string> = {
  name: 'Template',
  code: 'Code',
  purpose: 'Purpose',
  audience: 'For',
  termCode: 'Term',
  institutionCode: 'College',
  version: 'Version',
  status: 'Status',
  sectionCount: 'Sections',
  questionCount: 'Questions',
  submissionCount: 'Answered by',
  publishedAt: 'Published',
};

const templateRows = (caller: MockUser) => db().profileTemplates.filter(visibleTo(caller)).map(toRowDto);
const respond = (result: unknown) => (result instanceof Response ? result : ok(result));

export const profileTemplateHandlers = [
  http.get(api(ProfileRoutes.templates), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    return respond(gridPage(templateRows(caller), new URL(request.url), templateGrid, (row) => row));
  }),

  http.get(api(`${ProfileRoutes.templates}/values`), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    return respond(gridValues(templateRows(caller), new URL(request.url), templateGrid));
  }),

  http.get(api(`${ProfileRoutes.templates}/export`), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    const response = gridExport(templateRows(caller), new URL(request.url), templateGrid, TEMPLATE_EXPORT_HEADERS);
    if (response.ok) {
      auditWriter(caller, null)('Grid.Exported', 'Grid', 'profile-templates');
      saveDb();
    }
    return response;
  }),

  http.get(api(ProfileRoutes.templatePattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    const template = db().profileTemplates.find((item) => item.id === params.id);
    if (!template || !visibleTo(caller)(template)) return fail(404, 'NOT_FOUND', 'Not found.');
    return ok(toDetailDto(template, caller));
  }),

  http.post(api(ProfileRoutes.templates), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const body = (await request.json()) as SaveProfileTemplateRequest;
    const code = body.code.trim();
    if (!KEY_PATTERN.test(code) || code.length > CODE_MAX) {
      return fail(400, 'VALIDATION_FAILED', 'Use lowercase letters, numbers and underscores for the code.');
    }
    if (db().profileTemplates.some((item) => item.code === code)) {
      return fail(409, 'PROFILE_TEMPLATE_CODE_TAKEN', 'That template code is already used.');
    }
    const source = body.copyFromId ? db().profileTemplates.find((item) => item.id === body.copyFromId) : undefined;
    if (body.copyFromId && !source) return fail(404, 'NOT_FOUND', 'Not found.');
    const sectionIds = source ? [...source.sectionIds] : body.sectionIds;
    const problem = checkTemplate({ ...body, sectionIds });
    if (problem) return problem;
    const template: MockProfileTemplate = {
      id: nextId('pt'),
      code,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      purpose: body.purpose,
      audience: body.audience,
      termCode: body.termCode,
      institutionCode: body.institutionCode,
      version: 1,
      status: 'Draft',
      sectionIds,
      submissionCount: 0,
      publishedAt: null,
      publishedBy: null,
    };
    db().profileTemplates.push(template);
    auditWriter(caller, null)('ProfileTemplate.Created', 'ProfileTemplate', template.id, {
      field: 'Version',
      from: null,
      to: `${template.code} v1${source ? ` (copy of ${source.code} v${String(source.version)})` : ''}`,
    });
    saveDb();
    return ok(toDetailDto(template, caller), 201);
  }),

  http.put(api(ProfileRoutes.templatePattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const template = db().profileTemplates.find((item) => item.id === params.id);
    if (!template) return fail(404, 'NOT_FOUND', 'Not found.');
    if (template.status !== 'Draft') {
      return fail(409, 'PROFILE_TEMPLATE_NOT_DRAFT', 'Only a draft template can be changed.');
    }
    const body = (await request.json()) as SaveProfileTemplateRequest;
    const problem = checkTemplate(body);
    if (problem) return problem;
    const write = auditWriter(caller, null);
    const before = { ...template, sections: sectionKeys(template.sectionIds) };
    Object.assign(template, {
      name: body.name.trim(),
      description: body.description?.trim() || null,
      purpose: body.purpose,
      audience: body.audience,
      termCode: body.termCode,
      institutionCode: body.institutionCode,
      sectionIds: body.sectionIds,
    });
    const after = { ...template, sections: sectionKeys(template.sectionIds) };
    for (const field of [
      'name',
      'description',
      'purpose',
      'audience',
      'termCode',
      'institutionCode',
      'sections',
    ] as const) {
      if (JSON.stringify(before[field]) !== JSON.stringify(after[field])) {
        write('ProfileTemplate.Updated', 'ProfileTemplate', template.id, {
          field,
          from: before[field],
          to: after[field],
        });
      }
    }
    saveDb();
    return ok(toDetailDto(template, caller));
  }),

  http.get(api(ProfileRoutes.templateActionPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    const template = db().profileTemplates.find((item) => item.id === params.id);
    if (!template || !visibleTo(caller)(template)) return fail(404, 'NOT_FOUND', 'Not found.');

    if (params.action === 'history') return ok(historyOf(template));

    if (params.action === 'preview') {
      const query = new URL(request.url).searchParams;
      const studentId = query.get('studentId');
      const lang = (query.get('lang') ?? 'en') as FormLanguage;
      // Institution users preview the questions only, never a student's answers.
      if (studentId && caller.institution) return fail(404, 'NOT_FOUND', 'Not found.');
      const student = studentId ? db().students.find((item) => item.studentId === studentId) : null;
      if (studentId && !student) return fail(404, 'NOT_FOUND', 'Not found.');
      return ok(buildProfileForm(template, student ?? null, FORM_LANGUAGES.includes(lang) ? lang : 'en'));
    }
    return fail(404, 'NOT_FOUND', 'Not found.');
  }),

  http.post(api(ProfileRoutes.templatePreviewCheckPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.view');
    if (caller instanceof Response) return caller;
    const template = db().profileTemplates.find((item) => item.id === params.id);
    if (!template || !visibleTo(caller)(template)) return fail(404, 'NOT_FOUND', 'Not found.');
    const body = (await request.json()) as PreviewCheckRequest;
    if (body.studentId && caller.institution) return fail(404, 'NOT_FOUND', 'Not found.');
    const student = body.studentId ? db().students.find((item) => item.studentId === body.studentId) : null;
    if (body.studentId && !student) return fail(404, 'NOT_FOUND', 'Not found.');
    const lang = FORM_LANGUAGES.includes(body.lang) ? body.lang : 'en';
    const today = easternToday();
    const form = buildProfileForm(template, student ?? null, lang, today);
    return ok(checkForm(form, body.values, body.entries, today));
  }),

  http.post(api(ProfileRoutes.templateActionPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const template = db().profileTemplates.find((item) => item.id === params.id);
    if (!template) return fail(404, 'NOT_FOUND', 'Not found.');

    if (params.action === 'new-version') {
      if (draftOf(template.code)) {
        return fail(409, 'PROFILE_TEMPLATE_DRAFT_EXISTS', 'A draft of this template already exists.');
      }
      const versions = db().profileTemplates.filter((item) => item.code === template.code);
      const draft: MockProfileTemplate = {
        ...template,
        id: nextId('pt'),
        version: Math.max(...versions.map((item) => item.version)) + 1,
        status: 'Draft',
        sectionIds: [...template.sectionIds],
        submissionCount: 0,
        publishedAt: null,
        publishedBy: null,
      };
      db().profileTemplates.push(draft);
      auditWriter(caller, null)('ProfileTemplate.NewVersion', 'ProfileTemplate', draft.id, {
        field: 'Version',
        from: `v${String(template.version)}`,
        to: `v${String(draft.version)}`,
      });
      saveDb();
      return ok(toDetailDto(draft, caller), 201);
    }

    if (params.action === 'validate') return ok(problemsOf(template));

    const { reason } = (await request.json()) as ReasonRequest;

    if (params.action === 'publish') {
      if (template.status !== 'Draft') {
        return fail(409, 'PROFILE_TEMPLATE_NOT_DRAFT', 'Only a draft template can be published.');
      }
      if (!validReason(reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
      const problems = problemsOf(template);
      if (problems.length > 0) {
        return fail(400, 'PROFILE_TEMPLATE_INVALID', 'The template has problems.', { errors: problems });
      }
      const write = auditWriter(caller, reason);
      for (const other of db().profileTemplates) {
        if (other.status === 'Published' && sameScope(other, template)) {
          other.status = 'Retired';
          write('ProfileTemplate.Retired', 'ProfileTemplate', other.id, {
            field: 'Status',
            from: 'Published',
            to: 'Retired',
          });
        }
      }
      write('ProfileTemplate.Published', 'ProfileTemplate', template.id, {
        field: 'Status',
        from: 'Draft',
        to: 'Published',
      });
      Object.assign(template, {
        status: 'Published',
        publishedAt: new Date().toISOString(),
        publishedBy: caller.displayName,
      });
      saveDb();
      return ok(toDetailDto(template, caller));
    }

    if (params.action === 'retire') {
      if (template.status !== 'Published') {
        return fail(409, 'VALIDATION_FAILED', 'Only the published version can be retired.');
      }
      const isDefault = template.purpose === 'Profile' && template.audience === 'Student' && template.termCode === null;
      if (isDefault) {
        return fail(409, 'PROFILE_TEMPLATE_LAST_DEFAULT', 'Students always need a default profile template.');
      }
      if (!validReason(reason)) return fail(400, 'REASON_REQUIRED', 'Enter a reason.');
      template.status = 'Retired';
      auditWriter(caller, reason)('ProfileTemplate.Retired', 'ProfileTemplate', template.id, {
        field: 'Status',
        from: 'Published',
        to: 'Retired',
      });
      saveDb();
      return ok(toDetailDto(template, caller));
    }

    return fail(404, 'NOT_FOUND', 'Not found.');
  }),

  http.get(api(ProfileRoutes.sections), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, ['profileLibrary.view', 'profileTemplates.edit']);
    if (caller instanceof Response) return caller;
    const items = [...db().profileSections].sort((a, b) => a.title.localeCompare(b.title)).map(toSectionDto);
    return ok(grid(items));
  }),

  http.post(api(ProfileRoutes.sections), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const body = (await request.json()) as SaveProfileSectionRequest;
    const problem = checkSection(body, null);
    if (problem) return problem;
    const siblings = db().profileSections.filter((item) => item.parentSectionId === body.item.parentSectionId);
    const section: MockProfileSection = {
      ...body.item,
      id: nextId('s'),
      title: body.item.title.trim(),
      description: body.item.description?.trim() || null,
      sortOrder: siblings.length + 1,
    };
    db().profileSections.push(section);
    auditWriter(caller, body.reason)('ProfileSection.Created', 'ProfileSection', section.id, {
      field: 'SectionKey',
      from: null,
      to: section.sectionKey,
    });
    saveDb();
    return ok(toSectionDto(section), 201);
  }),

  http.put(api(ProfileRoutes.sectionPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const section = sectionById(String(params.id));
    if (!section) return fail(404, 'NOT_FOUND', 'Not found.');
    const body = (await request.json()) as SaveProfileSectionRequest;
    const problem = checkSection(body, section);
    if (problem) return problem;
    const before = { ...section };
    Object.assign(section, {
      ...body.item,
      id: section.id,
      title: body.item.title.trim(),
      description: body.item.description?.trim() || null,
    });
    writeChanges(auditWriter(caller, body.reason), 'ProfileSection', section.id, before, section, [
      'title',
      'description',
      'isRepeatable',
      'minEntries',
      'maxEntries',
      'rules',
      'isActive',
      'translations',
      'questions',
    ]);
    saveDb();
    return ok(toSectionDto(section));
  }),

  http.get(api(ProfileRoutes.questions), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, ['profileLibrary.view', 'profileTemplates.edit']);
    if (caller instanceof Response) return caller;
    const items = [...db().profileQuestions]
      .sort((a, b) => a.questionKey.localeCompare(b.questionKey))
      .map(toQuestionDto);
    return ok(grid(items));
  }),

  http.post(api(ProfileRoutes.questions), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const body = (await request.json()) as SaveProfileQuestionRequest;
    const problem = checkQuestion(body, null);
    if (problem) return problem;
    const created: MockProfileQuestion = {
      ...body.item,
      config: normalizeConfig(body.item.fieldType, body.item.config),
      id: nextId('q'),
      label: body.item.label.trim(),
      helpText: body.item.helpText?.trim() || null,
      placeholder: body.item.placeholder?.trim() || null,
      boundField: null,
      answerCount: 0,
    };
    db().profileQuestions.push(created);
    auditWriter(caller, body.reason)('ProfileQuestion.Created', 'ProfileQuestion', created.id, {
      field: 'QuestionKey',
      from: null,
      to: created.questionKey,
    });
    saveDb();
    return ok(toQuestionDto(created), 201);
  }),

  http.get(api(ProfileRoutes.questionPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, ['profileLibrary.view', 'profileTemplates.edit']);
    if (caller instanceof Response) return caller;
    const item = questionById(String(params.id));
    return item ? ok(toQuestionDto(item)) : fail(404, 'NOT_FOUND', 'Not found.');
  }),

  http.put(api(ProfileRoutes.questionPattern), async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'profileTemplates.edit');
    if (caller instanceof Response) return caller;
    const item = questionById(String(params.id));
    if (!item) return fail(404, 'NOT_FOUND', 'Not found.');
    const body = (await request.json()) as SaveProfileQuestionRequest;
    const problem = checkQuestion(body, item);
    if (problem) return problem;
    const before = { ...item };
    Object.assign(item, {
      ...body.item,
      config: normalizeConfig(body.item.fieldType, body.item.config),
      id: item.id,
      label: body.item.label.trim(),
      helpText: body.item.helpText?.trim() || null,
      placeholder: body.item.placeholder?.trim() || null,
    });
    writeChanges(auditWriter(caller, body.reason), 'ProfileQuestion', item.id, before, item, [
      'questionKey',
      'label',
      'helpText',
      'placeholder',
      'fieldType',
      'choiceCategory',
      'config',
      'includeInDelivery',
      'isActive',
      'translations',
    ]);
    saveDb();
    return ok(toQuestionDto(item));
  }),

  http.get(api(ProfileRoutes.studentLookup), async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const caller = requirePermission(request, 'students.view');
    if (caller instanceof Response) return caller;
    const term = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase();
    const items: StudentRef[] = db()
      .students.filter(
        (student) =>
          !term ||
          `${student.firstName} ${student.lastName}`.toLowerCase().includes(term) ||
          student.sasid.includes(term),
      )
      .slice(0, STUDENT_LOOKUP_MAX)
      .map((student) => ({
        studentId: student.studentId,
        displayName: `${student.firstName} ${student.lastName}`,
        firstName: student.firstName,
        lastName: student.lastName,
        sasidLast4: student.sasid.slice(-4),
      }));
    return ok(items);
  }),
];
