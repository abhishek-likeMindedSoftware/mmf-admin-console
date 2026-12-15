import type {
  AddressValue,
  FormLanguage,
  ProfileAnswerValue,
  ProfileFormDto,
  ProfileQuestionDto,
  ProfileSectionDto,
} from '@mmf/shared';
import {
  answerFact,
  easternToday,
  factsFor,
  formatDate,
  formatNumber,
  initialValues,
  isIsoDate,
  progressOf,
} from '@mmf/shared';
import { db } from './db';
import type { MockProfileQuestion, MockProfileSection, MockProfileTemplate } from './fixtures/profiles';
import { choiceCategoryFixtures } from './fixtures/profiles';
import type { MockStudent } from './fixtures/students';

/** The FieldPolicy rows bound questions use (02-data-model section 6): the record field, its source and editability. */
const boundFields: Record<
  string,
  { read: (student: MockStudent) => ProfileAnswerValue; source: string; editable: boolean }
> = {
  'Student.FirstName': { read: (s) => s.firstName, source: 'From your school record (DESE)', editable: false },
  'Student.LastName': { read: (s) => s.lastName, source: 'From your school record (DESE)', editable: false },
  'Student.DateOfBirth': { read: (s) => s.dateOfBirth, source: 'From your school record (DESE)', editable: false },
  'Student.HighSchool': { read: (s) => s.highSchool, source: 'From your school record (DESE)', editable: false },
  'Student.GraduationYear': {
    read: (s) => s.graduationYear,
    source: 'From your school record (DESE)',
    editable: false,
  },
  'Student.Email': { read: (s) => s.email, source: 'From your account', editable: true },
  'Student.MobilePhone': { read: (s) => s.mobilePhone, source: 'From your account', editable: true },
};

const ADULT_AGE = 18;

/** Age in whole years on an Eastern Time date (yyyy-MM-dd), as the API counts it. */
const ageOn = (birthDate: string, today: string) => {
  const [by, bm, bd] = birthDate.split('-').map(Number) as [number, number, number];
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number];
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
};

/** How a value reads on screen: choice labels, Yes or No, dates and dollar amounts as the API sends them. */
const displayOf = (question: ProfileQuestionDto, value: ProfileAnswerValue): string | null => {
  if (value === null || value === '') return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const label = (code: string) => question.choices?.find((choice) => choice.code === code)?.label ?? code;
  if (Array.isArray(value)) return value.map(label).join(', ');
  if (typeof value === 'object') {
    if (question.fieldType === 'Address') {
      const address = value as AddressValue;
      return [address.line1, address.line2, address.city, [address.state, address.postalCode].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ');
    }
    return null;
  }
  if (typeof value === 'number') {
    const isMoney = question.fieldType === 'Currency' || question.config.resultType === 'currency';
    return isMoney ? `$${formatNumber(value)}` : formatNumber(value);
  }
  if (isIsoDate(value)) return formatDate(value);
  return question.choices ? label(value) : value;
};

/** The facts the API sends for a student (profile-question-types.md section 5). */
function studentFacts(student: MockStudent | null, today: string): ProfileFormDto['facts'] {
  if (!student) return {};
  return {
    'student.isUnder18': ageOn(student.dateOfBirth, today) < ADULT_AGE,
    'student.graduationYear': student.graduationYear,
    'student.state': student.state,
    'student.firstName': student.firstName,
    'student.lastName': student.lastName,
    'student.fullName': `${student.firstName} ${student.lastName}`,
    'student.dateOfBirth': student.dateOfBirth,
    'student.highSchool': student.highSchool,
  };
}

/**
 * Builds the form a person sees for a template version (the same builder the portal mocks use): sections in order,
 * wording in the chosen language with English as the fallback, choices, and the student's values when given.
 */
export function buildProfileForm(
  template: MockProfileTemplate,
  student: MockStudent | null,
  language: FormLanguage,
  today: string = easternToday(),
): ProfileFormDto {
  const translated = language === 'en' ? null : language;
  const questionOf = (id: string) => db().profileQuestions.find((item) => item.id === id);
  const bankByKey = (key: string | undefined) =>
    key ? db().profileQuestions.find((item) => item.questionKey === key && item.isActive) : undefined;
  const facts = studentFacts(student, today);

  const choicesOf = (item: MockProfileQuestion) => {
    if (!item.choiceCategory) return null;
    const all = choiceCategoryFixtures.find((category) => category.code === item.choiceCategory)?.choices ?? [];
    const allowed = item.config.allowedChoices;
    return allowed ? all.filter((choice) => allowed.includes(choice.code)) : all;
  };

  const toQuestion = (
    item: MockProfileQuestion,
    isRequired: boolean,
    rules: ProfileQuestionDto['rules'],
    readValue: (key: string) => ProfileAnswerValue,
  ) => {
    // A Reference is sent as its target: the target's type, choices and config, and the target's answer.
    const target = item.fieldType === 'Reference' ? bankByKey(item.config.referenceKey) : undefined;
    const shape = target ?? item;
    const words = translated ? item.translations[translated] : undefined;
    const targetWords = target && translated ? target.translations[translated] : undefined;
    const bound = shape.boundField ? boundFields[shape.boundField] : undefined;
    const valueKey = shape.questionKey;
    let value = readValue(valueKey);
    if (shape.fieldType === 'Hidden') value ??= shape.config.defaultValue ?? null;
    if (shape.fieldType === 'Display') {
      const source = shape.config.source ?? '';
      value = (source.startsWith('answer:') ? readValue(source.slice('answer:'.length)) : facts[source]) ?? null;
    }
    const question: ProfileQuestionDto = {
      key: item.questionKey,
      label: words?.label || item.label || targetWords?.label || target?.label || '',
      helpText: words?.helpText ?? item.helpText ?? target?.helpText ?? null,
      placeholder: words?.placeholder ?? item.placeholder ?? target?.placeholder ?? null,
      fieldType: shape.fieldType,
      choices: choicesOf(shape),
      config: shape.config,
      valueKey,
      referenceKey: target ? target.questionKey : null,
      answeredAt: value !== null ? (student?.answeredAt?.[valueKey] ?? null) : null,
      isRequired,
      rules,
      boundField: shape.boundField,
      sourceLabel: bound?.source ?? null,
      editable: bound ? bound.editable : true,
      requiresReview: false,
      value,
      displayValue: null,
      pendingCorrection: null,
    };
    question.displayValue = displayOf(question, value);
    return question;
  };

  const toSection = (section: MockProfileSection): ProfileSectionDto => {
    const words = translated ? section.translations[translated] : undefined;
    const questions = section.questions
      .filter((placement) => placement.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .flatMap((placement) => {
        const item = questionOf(placement.questionId);
        if (!item?.isActive) return [];
        const readValue = (key: string): ProfileAnswerValue => {
          if (section.isRepeatable || !student) return null;
          const owner = bankByKey(key);
          const bound = owner?.boundField ? boundFields[owner.boundField] : undefined;
          return bound ? bound.read(student) : (student.answers[key] ?? null);
        };
        return [toQuestion(item, placement.isRequired, placement.rules, readValue)];
      });
    return {
      key: section.sectionKey,
      title: words?.title || section.title,
      description: words?.description ?? section.description,
      rules: section.rules,
      isRepeatable: section.isRepeatable,
      minEntries: section.minEntries,
      maxEntries: section.maxEntries,
      questions,
      entries: section.isRepeatable ? (student?.entries[section.sectionKey] ?? []) : null,
      subSections: db()
        .profileSections.filter((sub) => sub.parentSectionId === section.id && sub.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(toSection),
    };
  };

  const sections = template.sectionIds
    .map((id) => db().profileSections.find((item) => item.id === id))
    .filter((item): item is MockProfileSection => !!item && item.isActive)
    .map(toSection);

  const form: ProfileFormDto = {
    templateCode: template.code,
    templateVersion: template.version,
    title: template.name,
    readOnly: true,
    facts,
    completenessPercent: 0,
    missingRequired: [],
    sections,
  };
  const { values, entries } = initialValues(form);
  // Calculation questions carry the result the API works out from the stored answers.
  const calculated = factsFor(form, values, today);
  const visit = (section: ProfileSectionDto) => {
    if (!section.isRepeatable) {
      for (const question of section.questions) {
        if (question.fieldType !== 'Calculation') continue;
        question.value = calculated[answerFact(question.key)] ?? null;
        question.displayValue = displayOf(question, question.value);
      }
    }
    section.subSections.forEach(visit);
  };
  sections.forEach(visit);
  const progress = progressOf(form, values, entries, today);
  return { ...form, completenessPercent: progress.percent, missingRequired: progress.missing };
}
