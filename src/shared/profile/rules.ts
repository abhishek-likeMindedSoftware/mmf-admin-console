import type { ProfileAnswerValue, ProfileConditionGroup, ProfileRuleSet } from '../api/console-types';

/**
 * Profile show and require rules (03-business-rules.md section 2.1). The API's ProfileRuleEvaluator gives the same
 * answers: both run every case in Documents/docs/mymassfuture/profile-rule-cases.json.
 */
export type RuleFacts = Readonly<Record<string, ProfileAnswerValue | undefined>>;

type Condition = ProfileConditionGroup['conditions'][number];

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

const compare = (actual: unknown, expected: unknown, test: (a: number, b: number) => boolean) =>
  typeof actual === 'number' && typeof expected === 'number' && test(actual, expected);

export function conditionMatches(condition: Condition, facts: RuleFacts): boolean {
  const actual = facts[condition.fact];
  const expected = condition.value;
  switch (condition.op) {
    case 'isTrue':
      return actual === true;
    case 'isFalse':
      return actual === false;
    case 'isFilled':
      return !isBlank(actual);
    case 'isBlank':
      return isBlank(actual);
    case 'eq':
      return actual === expected;
    case 'neq':
      return actual !== expected;
    case 'gt':
      return compare(actual, expected, (a, b) => a > b);
    case 'gte':
      return compare(actual, expected, (a, b) => a >= b);
    case 'lt':
      return compare(actual, expected, (a, b) => a < b);
    case 'lte':
      return compare(actual, expected, (a, b) => a <= b);
    case 'in':
      return Array.isArray(expected) && expected.includes(actual);
    case 'contains':
      return Array.isArray(actual) && actual.includes(expected as string);
  }
}

/** A group with no conditions matches; `match` defaults to all. */
export function groupMatches(group: ProfileConditionGroup, facts: RuleFacts): boolean {
  if (group.conditions.length === 0) return true;
  return group.match === 'any'
    ? group.conditions.some((condition) => conditionMatches(condition, facts))
    : group.conditions.every((condition) => conditionMatches(condition, facts));
}

export const isShown = (rules: ProfileRuleSet | null | undefined, facts: RuleFacts) =>
  !rules?.showWhen || groupMatches(rules.showWhen, facts);

/** A hidden question is never required. */
export const isRequiredNow = (rules: ProfileRuleSet | null | undefined, baseRequired: boolean, facts: RuleFacts) =>
  isShown(rules, facts) && (baseRequired || (!!rules?.requireWhen && groupMatches(rules.requireWhen, facts)));

/** The fact name a rule uses for a question's answer. */
export const answerFact = (questionKey: string) => `answer:${questionKey}`;
