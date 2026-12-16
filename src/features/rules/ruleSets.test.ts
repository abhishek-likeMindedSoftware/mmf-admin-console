import type { IdentityQuestionRuleDto } from '@mmf/shared';
import { referenceSchema } from '@/features/reference/referenceSets';
import {
  fieldPoliciesConfig,
  identityPoolWarning,
  identityQuestionsConfig,
  isRuleSet,
  ruleConfigs,
  taskTemplatesConfig,
} from './ruleSets';

const REASON = 'Updating the program rules for the new term.';

const question = (code: string, isSchoolHistory: boolean, isActive = true): IdentityQuestionRuleDto => ({
  id: code,
  code,
  prompt: `${code}?`,
  sourceField: 'City',
  isSchoolHistory,
  distractorRule: 'NearbyCities',
  choiceCount: 4,
  isActive,
});

describe('rules sets', () => {
  it('knows the three sets', () => {
    expect(Object.keys(ruleConfigs)).toEqual(['field-policies', 'identity-questions', 'task-templates']);
    expect(isRuleSet('identity-questions')).toBe(true);
    expect(isRuleSet('settings')).toBe(false);
    expect(isRuleSet(undefined)).toBe(false);
  });

  it('allows DHE review only for a field students can change', () => {
    const form = { ...fieldPoliciesConfig.toForm(null), requiresDheReview: true };
    expect(fieldPoliciesConfig.check?.(form)?.field).toBe('requiresDheReview');
    expect(fieldPoliciesConfig.check?.({ ...form, studentEditable: true })).toBeNull();

    const schema = referenceSchema(fieldPoliciesConfig.fields, fieldPoliciesConfig.check);
    const valid = {
      ...fieldPoliciesConfig.toForm(null),
      entityName: 'Student',
      fieldName: 'PreferredName',
      displayLabel: 'Preferred name',
      section: 'Identity',
      sourceLabel: 'You added this',
      reason: REASON,
    };
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse({ ...valid, fieldName: 'preferred name' }).success).toBe(false);
  });

  it('pairs each answer field with its distractor rule', () => {
    const form = { ...identityQuestionsConfig.toForm(null), sourceField: 'HighSchool', distractorRule: 'NearbyCities' };
    expect(identityQuestionsConfig.check?.(form)?.field).toBe('distractorRule');
    expect(identityQuestionsConfig.check?.({ ...form, distractorRule: 'SameDistrictHighSchools' })).toBeNull();
  });

  it('warns when fewer than three active questions or none about school history would remain', () => {
    const others = [question('HIGH_SCHOOL', true), question('CITY', false), question('STREET', false, false)];
    expect(identityPoolWarning(true, false, others)).toBeNull();
    expect(identityPoolWarning(false, false, others)).toMatch(/2 active questions would remain/);
    expect(identityPoolWarning(true, true, [question('CITY', false), question('PHONE', false)])).toBeNull();
    expect(identityPoolWarning(true, false, [question('CITY', false), question('PHONE', false)])).toMatch(/0 about school history/);
  });

  it('keeps the due days and the completing event consistent with the rules', () => {
    const form = { ...taskTemplatesConfig.toForm(null), code: 'VISIT', title: 'Visit {{institution}}', stage: 'GetReady', appliesWhen: 'Always' };
    expect(taskTemplatesConfig.check?.(form)).toBeNull();
    expect(taskTemplatesConfig.check?.({ ...form, title: 'Visit {{college}}' })?.field).toBe('title');
    expect(taskTemplatesConfig.check?.({ ...form, dueDays: '14' })?.field).toBe('dueDays');
    expect(taskTemplatesConfig.check?.({ ...form, dueRule: 'DaysBeforeTermStart' })?.field).toBe('dueDays');
    expect(taskTemplatesConfig.check?.({ ...form, completionMode: 'System' })?.field).toBe('systemEventCode');
    expect(taskTemplatesConfig.check?.({ ...form, systemEventCode: 'ClaimSubmitted' })?.field).toBe('systemEventCode');
    expect(taskTemplatesConfig.check?.({ ...form, completionMode: 'System', systemEventCode: 'ClaimSubmitted' })).toBeNull();
    expect(taskTemplatesConfig.toItem({ ...form, dueRule: 'DaysBeforeTermStart', dueDays: '14' })).toMatchObject({
      dueRule: 'DaysBeforeTermStart',
      dueDays: 14,
      systemEventCode: null,
      description: null,
    });
  });
});
