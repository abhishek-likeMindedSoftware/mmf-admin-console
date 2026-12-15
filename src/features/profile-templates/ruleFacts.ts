import {
  answerFact,
  type ConsoleLookupsDto,
  type KNOWN_FACTS,
  type ProfileQuestionAdminDto,
  type ProfileRuleOp,
  type ProfileSectionAdminDto,
} from '@mmf/shared';

/** How a fact's value is compared, which picks the operators and the value input. */
export type FactKind = 'boolean' | 'number' | 'text' | 'choice' | 'multi' | 'presence';

export interface FactOption {
  fact: string;
  label: string;
  kind: FactKind;
  choices?: { code: string; label: string }[];
}

export const opLabels: Record<ProfileRuleOp, string> = {
  isTrue: 'is yes',
  isFalse: 'is no',
  isFilled: 'is answered',
  isBlank: 'is not answered',
  eq: 'is',
  neq: 'is not',
  gt: 'is more than',
  gte: 'is at least',
  lt: 'is less than',
  lte: 'is at most',
  in: 'is one of',
  contains: 'includes',
};

export const opsFor: Record<FactKind, ProfileRuleOp[]> = {
  boolean: ['isTrue', 'isFalse', 'isFilled', 'isBlank'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isFilled', 'isBlank'],
  text: ['eq', 'neq', 'in', 'isFilled', 'isBlank'],
  choice: ['eq', 'neq', 'in', 'isFilled', 'isBlank'],
  multi: ['contains', 'isFilled', 'isBlank'],
  presence: ['isFilled', 'isBlank'],
};

/** Operators that compare against nothing. */
export const noValueOps: ProfileRuleOp[] = ['isTrue', 'isFalse', 'isFilled', 'isBlank'];

const HOUSING_CHOICES = [
  { code: 'OnCampus', label: 'On campus' },
  { code: 'OffCampus', label: 'Off campus' },
  { code: 'Undecided', label: 'Undecided' },
];

/** What each known fact is called in pickers (profile-question-types.md section 5). */
export const factLabels: Record<(typeof KNOWN_FACTS)[number], string> = {
  'student.isUnder18': 'Student is under 18',
  'student.graduationYear': 'Student graduation year',
  'student.state': 'Student state (two letters)',
  'student.firstName': 'Student first name',
  'student.lastName': 'Student last name',
  'student.fullName': 'Student full name',
  'student.dateOfBirth': 'Student date of birth',
  'student.highSchool': 'Student high school',
  'guardian.fullName': 'Guardian full name',
  'claim.institutionCode': 'Claim college',
  'claim.housingInterest': 'Claim housing interest',
};

/** Facts about the person and the claim (03-business-rules.md section 2.1). */
export function systemFacts(lookups: ConsoleLookupsDto | undefined, claimQuestions: boolean): FactOption[] {
  const facts: FactOption[] = [
    { fact: 'student.isUnder18', label: factLabels['student.isUnder18'], kind: 'boolean' },
    { fact: 'student.graduationYear', label: factLabels['student.graduationYear'], kind: 'number' },
    { fact: 'student.state', label: factLabels['student.state'], kind: 'text' },
    { fact: 'student.firstName', label: factLabels['student.firstName'], kind: 'text' },
    { fact: 'student.lastName', label: factLabels['student.lastName'], kind: 'text' },
    { fact: 'student.highSchool', label: factLabels['student.highSchool'], kind: 'text' },
    { fact: 'student.dateOfBirth', label: factLabels['student.dateOfBirth'], kind: 'presence' },
  ];
  if (claimQuestions) {
    facts.push(
      {
        fact: 'claim.institutionCode',
        label: factLabels['claim.institutionCode'],
        kind: 'choice',
        choices: (lookups?.institutions ?? []).map((item) => ({ code: item.code, label: item.shortName })),
      },
      {
        fact: 'claim.housingInterest',
        label: factLabels['claim.housingInterest'],
        kind: 'choice',
        choices: HOUSING_CHOICES,
      },
    );
  }
  return facts;
}

const CALCULATION_KINDS: Record<string, FactKind> = {
  number: 'number',
  currency: 'number',
  boolean: 'boolean',
  text: 'text',
  date: 'presence',
};

function questionFact(question: ProfileQuestionAdminDto, lookups: ConsoleLookupsDto | undefined): FactOption | null {
  const choices = lookups?.choiceCategories.find((category) => category.code === question.choiceCategory)?.choices;
  const base = { fact: answerFact(question.questionKey), label: question.label };
  switch (question.fieldType) {
    case 'Content':
    case 'Display':
    case 'Reference':
      // A Reference edits its target's answer: rules refer to the target.
      return null;
    case 'YesNo':
    case 'Toggle':
    case 'Acknowledgement':
      return { ...base, kind: 'boolean' };
    case 'Number':
    case 'Decimal':
    case 'Currency':
    case 'Year':
      return { ...base, kind: 'number' };
    case 'SingleChoice':
      return { ...base, kind: 'choice', choices: choices ?? [] };
    case 'MultiChoice':
    case 'Ranking':
      return { ...base, kind: 'multi', choices: choices ?? [] };
    case 'Calculation':
      return { ...base, kind: CALCULATION_KINDS[question.config.resultType ?? 'number'] ?? 'text' };
    case 'File':
    case 'Date':
    case 'Address':
    case 'Matrix':
    case 'Signature':
      return { ...base, kind: 'presence' };
    default:
      return { ...base, kind: 'text' };
  }
}

/**
 * The questions a rule may refer to: only those placed earlier in the form (business rules 2.1). `sections` is the form
 * order (each top-level section followed by its sub-sections); the target is a section or one question in it.
 */
export function earlierQuestionFacts(
  sections: ProfileSectionAdminDto[],
  questions: ProfileQuestionAdminDto[],
  lookups: ConsoleLookupsDto | undefined,
  target: { sectionId: string; questionId: string | null },
): FactOption[] {
  const byId = new Map(questions.map((item) => [item.id, item]));
  const facts: FactOption[] = [];
  for (const section of sections) {
    const placements = section.questions
      .filter((placement) => placement.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    for (const placement of placements) {
      if (
        section.id === target.sectionId &&
        (target.questionId === null || placement.questionId === target.questionId)
      ) {
        return facts;
      }
      const item = byId.get(placement.questionId);
      const fact = item?.isActive ? questionFact(item, lookups) : null;
      if (fact) facts.push(fact);
    }
    if (section.id === target.sectionId) return facts;
  }
  return facts;
}
