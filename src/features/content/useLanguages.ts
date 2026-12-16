import { useCallback, useMemo } from 'react';
import { useLookupsQuery } from '@/api/adminApi';

/** The Language lookup list (the five portal languages), the same list the API checks a translation against. */
const LANGUAGE_CATEGORY = 'Language';

export interface LanguageChoice {
  code: string;
  label: string;
}

/** The portal languages from the console lookups, in their list order. */
export function useLanguages(): { languages: LanguageChoice[]; isLoading: boolean } {
  const lookups = useLookupsQuery();
  const languages = useMemo(
    () => lookups.data?.choiceCategories.find((category) => category.code === LANGUAGE_CATEGORY)?.choices ?? [],
    [lookups.data],
  );
  return { languages, isLoading: lookups.isLoading };
}

/** A language code as its name ("Spanish"); the code itself while the list loads or for an unknown code. */
export function useLanguageLabel(): (code: string) => string {
  const { languages } = useLanguages();
  return useCallback(
    (code: string) => languages.find((language) => language.code === code)?.label ?? code,
    [languages],
  );
}
