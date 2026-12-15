import { useEffect, useRef, useState } from 'react';
import { useLookupsQuery } from '@/api/adminApi';
import { useProfileQuestionsQuery } from '@/api/profileTemplatesApi';
import { type QuestionSchemaContext, questionSchemaFor } from './schemas';

/**
 * The question form's schema, made once, reading the question bank and the choice lists as they load so its settings
 * checks match the API's (references, display sources, calculation names and allowed choices).
 */
export function useQuestionSchema() {
  const bank = useProfileQuestionsQuery();
  const lookups = useLookupsQuery();
  const context = useRef<QuestionSchemaContext>({ questions: [], choiceCodesOf: () => null });
  useEffect(() => {
    const categories = lookups.data?.choiceCategories ?? [];
    context.current = {
      questions: bank.data?.items ?? [],
      choiceCodesOf: (code) =>
        categories.find((category) => category.code === code)?.choices.map((choice) => choice.code) ?? null,
    };
  }, [bank.data, lookups.data]);
  const [schema] = useState(() => questionSchemaFor(() => context.current));
  return schema;
}
