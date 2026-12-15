import type { ProfileAnswerValue } from '../api/console-types';
import shared from '../../../../Documents/docs/mymassfuture/profile-answer-cases.json';
import { validateAnswer, type ValidatedQuestion } from './validate';

interface AnswerCase {
  name: string;
  question: ValidatedQuestion;
  value?: ProfileAnswerValue;
  required: boolean;
  facts?: Record<string, unknown>;
  expected: string[];
}

const cases = shared.cases as unknown as AnswerCase[];

describe('validateAnswer (shared cases, the same file as the API)', () => {
  it.each(cases.map((item) => [item.name, item] as const))('%s', (_name, item) => {
    expect(
      validateAnswer(item.question, item.value, {
        required: item.required,
        facts: item.facts ?? {},
        today: shared.today,
      }),
    ).toEqual(item.expected);
  });
});
