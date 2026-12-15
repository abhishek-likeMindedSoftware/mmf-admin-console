import type { CalculationResultType } from '../api/console-types';
import shared from '../../../../Documents/docs/mymassfuture/profile-calculation-cases.json';
import { calculationReferences, convertCalculation, evaluateCalculation, parseCalculation } from './calculate';

interface CalcCase {
  name: string;
  expression: string;
  resultType?: CalculationResultType;
  decimals?: number;
  facts: Record<string, unknown>;
  expected: unknown;
}

const cases = shared.cases as CalcCase[];

describe('calculations (shared cases, the same file as the API)', () => {
  it.each(cases.map((item) => [item.name, item] as const))('%s', (_name, item) => {
    const raw = evaluateCalculation(item.expression, item.facts, shared.today);
    const value = item.resultType ? convertCalculation(raw, item.resultType, item.decimals) : raw;
    expect(value).toEqual(item.expected);
  });

  it.each(shared.parseErrors)('does not parse %s', (expression) => {
    expect(parseCalculation(expression).ok).toBe(false);
  });

  it('lists the names an expression reads', () => {
    expect(
      calculationReferences('if({household_size} > 0, {household_income} / {household_size}, {student.state})'),
    ).toEqual(['household_size', 'household_income', 'student.state']);
  });
});
