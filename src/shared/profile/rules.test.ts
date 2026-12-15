import type { ProfileRuleSet } from '../api/console-types';
import cases from '../../../../Documents/docs/mymassfuture/profile-rule-cases.json';
import { isRequiredNow, isShown, type RuleFacts } from './rules';

interface RuleCase {
  name: string;
  facts: RuleFacts;
  rules: ProfileRuleSet | null;
  baseRequired: boolean;
  expected: { visible: boolean; required: boolean };
}

describe('profile rules (shared cases with the API)', () => {
  it.each((cases as { cases: RuleCase[] }).cases.map((item) => [item.name, item] as const))('%s', (_name, item) => {
    expect(isShown(item.rules, item.facts)).toBe(item.expected.visible);
    expect(isRequiredNow(item.rules, item.baseRequired, item.facts)).toBe(item.expected.required);
  });
});
