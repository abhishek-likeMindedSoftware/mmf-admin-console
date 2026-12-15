import type { ProfileAnswerValue, ProfileFormDto, ProfileQuestionDto, ProfileSectionDto } from '../api/console-types';
import { calculate } from './calculate';
import { answerFact, isRequiredNow, isShown, type RuleFacts } from './rules';
import { type ValidatedQuestion, validateAnswer } from './validate';

export type FormValues = Record<string, ProfileAnswerValue>;
export type FormEntries = Record<string, { id: string; values: FormValues }[]>;

/** Types a person never answers: not counted in progress, never required (profile-question-types.md section 6). */
export const NOT_ANSWERED_TYPES: ReadonlySet<ProfileQuestionDto['fieldType']> = new Set([
  'Content',
  'Display',
  'Calculation',
  'Hidden',
]);

export const isAnswerable = (question: Pick<ProfileQuestionDto, 'fieldType'>) =>
  !NOT_ANSWERED_TYPES.has(question.fieldType);

/** The question as the validator reads it: choice codes only. */
export const validatedQuestion = (question: ProfileQuestionDto): ValidatedQuestion => ({
  fieldType: question.fieldType,
  config: question.config,
  choices: question.choices?.map((choice) => choice.code) ?? null,
});

const blank = (question: ProfileQuestionDto, value: ProfileAnswerValue | undefined) =>
  validateAnswer(validatedQuestion(question), value, { required: true, facts: {}, today: '' }).includes('required') ||
  (question.fieldType === 'Acknowledgement' && value !== true);

/** Every section and sub-section, depth first. */
const walk = (sections: ProfileSectionDto[]): ProfileSectionDto[] =>
  sections.flatMap((section) => [section, ...walk(section.subSections)]);

/** The values the form starts with, keyed by `valueKey`, and each repeatable section's entries. */
export function initialValues(form: ProfileFormDto): { values: FormValues; entries: FormEntries } {
  const values: FormValues = {};
  const entries: FormEntries = {};
  for (const section of walk(form.sections)) {
    if (section.isRepeatable) entries[section.key] = section.entries ?? [];
    else {
      for (const question of section.questions) {
        // A switch starts off: false is its answer until the person turns it on.
        values[question.valueKey] ??= question.fieldType === 'Toggle' ? (question.value ?? false) : question.value;
      }
    }
  }
  return { values, entries };
}

/**
 * Facts for rules, Display and Calculations: the form's facts, `answer:<key>` for every value (a Reference mirrors
 * its target), then each Calculation's result in dependency order (repeated passes settle chains of calculations).
 */
export function factsWithCalculations(
  questions: readonly ProfileQuestionDto[],
  values: FormValues,
  base: RuleFacts,
  today: string,
): Record<string, ProfileAnswerValue> {
  const facts: Record<string, ProfileAnswerValue> = { ...base } as Record<string, ProfileAnswerValue>;
  for (const [key, value] of Object.entries(values)) facts[answerFact(key)] = value;
  for (const question of questions) {
    if (question.referenceKey) facts[answerFact(question.key)] = values[question.valueKey] ?? null;
  }
  const calculations = questions.filter((question) => question.fieldType === 'Calculation');
  for (let pass = 0; pass <= calculations.length; pass += 1) {
    let changed = false;
    for (const question of calculations) {
      const result = calculate(question.config, facts, today);
      if (facts[answerFact(question.key)] !== result) {
        facts[answerFact(question.key)] = result;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return facts;
}

const topLevelQuestions = (form: ProfileFormDto) =>
  walk(form.sections)
    .filter((section) => !section.isRepeatable)
    .flatMap((section) => section.questions);

/** The form's facts with every answer and Calculation result, for the rule evaluator. */
export function factsFor(form: ProfileFormDto, values: FormValues, today: string): RuleFacts {
  return factsWithCalculations(topLevelQuestions(form), values, form.facts, today);
}

/**
 * Completion the same way the API counts it: visible required questions a person answers, rounded down. A visible
 * repeatable section with a required question counts once, answered when it has at least its minimum entries.
 */
export function progressOf(form: ProfileFormDto, values: FormValues, entries: FormEntries, today: string) {
  const facts = factsFor(form, values, today);
  const missing: ProfileFormDto['missingRequired'] = [];
  let required = 0;
  const visit = (section: ProfileSectionDto) => {
    if (!isShown(section.rules, facts)) return;
    if (section.isRepeatable) {
      const first = section.questions.find(
        (question) => isAnswerable(question) && (question.isRequired || question.rules?.requireWhen),
      );
      if (first) {
        required += 1;
        if ((entries[section.key]?.length ?? 0) < (section.minEntries ?? 1)) {
          missing.push({ sectionKey: section.key, questionKey: first.key, label: section.title });
        }
      }
    } else {
      for (const question of section.questions) {
        if (!isAnswerable(question) || !isRequiredNow(question.rules, question.isRequired, facts)) continue;
        required += 1;
        if (blank(question, values[question.valueKey])) {
          missing.push({ sectionKey: section.key, questionKey: question.key, label: question.label });
        }
      }
    }
    section.subSections.forEach(visit);
  };
  form.sections.forEach(visit);
  const percent = required === 0 ? 100 : Math.floor(((required - missing.length) / required) * 100);
  return { percent, missing };
}

/**
 * Every error in a filled form, as the API's preview check returns it (profile-question-types.md section 7): shown
 * questions in shown sections, each entry of a repeatable section with its own facts, and too few entries.
 */
export function checkForm(
  form: ProfileFormDto,
  values: FormValues,
  entries: FormEntries,
  today: string,
): { errors: FormCheckError[]; calculated: Record<string, ProfileAnswerValue> } {
  const facts = factsFor(form, values, today);
  const errors: FormCheckError[] = [];
  const checkQuestions = (
    section: ProfileSectionDto,
    current: FormValues,
    questionFacts: RuleFacts,
    entryId: string | null,
  ) => {
    for (const question of section.questions) {
      if (!isShown(question.rules, questionFacts)) continue;
      const required = isAnswerable(question) && isRequiredNow(question.rules, question.isRequired, questionFacts);
      const codes = validateAnswer(validatedQuestion(question), current[question.valueKey], {
        required,
        facts: questionFacts,
        today,
      });
      if (codes.length) errors.push({ sectionKey: section.key, entryId, questionKey: question.key, codes });
    }
  };
  const visit = (section: ProfileSectionDto) => {
    if (!isShown(section.rules, facts)) return;
    if (section.isRepeatable) {
      const list = entries[section.key] ?? [];
      const first = section.questions.find(
        (question) => isAnswerable(question) && (question.isRequired || question.rules?.requireWhen),
      );
      if (first && list.length < (section.minEntries ?? 1)) {
        errors.push({ sectionKey: section.key, entryId: null, questionKey: first.key, codes: ['required'] });
      }
      for (const entry of list) {
        checkQuestions(
          section,
          entry.values,
          factsWithCalculations(section.questions, entry.values, facts, today),
          entry.id,
        );
      }
    } else checkQuestions(section, values, facts, null);
    section.subSections.forEach(visit);
  };
  form.sections.forEach(visit);
  const calculated: Record<string, ProfileAnswerValue> = {};
  for (const question of topLevelQuestions(form)) {
    if (question.fieldType === 'Calculation') calculated[question.key] = facts[answerFact(question.key)] ?? null;
  }
  return { errors, calculated };
}

export interface FormCheckError {
  sectionKey: string;
  entryId: string | null;
  questionKey: string;
  codes: string[];
}
