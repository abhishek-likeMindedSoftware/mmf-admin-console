import type {
  ProfileQuestionAdminDto,
  ProfileSectionAdminDto,
  QuestionTranslation,
  SectionTranslation,
  TranslationLanguage,
} from '@mmf/shared';

export const translationLanguages: { value: TranslationLanguage; label: string }[] = [
  { value: 'es', label: 'Spanish' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'ru', label: 'Russian' },
];

type SectionWords = Record<TranslationLanguage, { title: string; description: string }>;
type QuestionWords = Record<TranslationLanguage, { label: string; helpText: string; placeholder: string }>;

const each = <T>(make: (language: TranslationLanguage) => T) =>
  Object.fromEntries(translationLanguages.map(({ value }) => [value, make(value)])) as Record<TranslationLanguage, T>;

/** The form's translation fields, empty strings where a language has no wording. */
export const sectionWordsOf = (section: ProfileSectionAdminDto | null): SectionWords =>
  each((language) => {
    const words = section?.translations[language];
    return { title: words?.title ?? '', description: words?.description ?? '' };
  });

export const questionWordsOf = (question: ProfileQuestionAdminDto | null): QuestionWords =>
  each((language) => {
    const words = question?.translations[language];
    return { label: words?.label ?? '', helpText: words?.helpText ?? '', placeholder: words?.placeholder ?? '' };
  });

/** Only languages with wording are saved; the rest fall back to English. */
export function sectionTranslationsFrom(words: SectionWords): Partial<Record<TranslationLanguage, SectionTranslation>> {
  const result: Partial<Record<TranslationLanguage, SectionTranslation>> = {};
  for (const { value } of translationLanguages) {
    const item = words[value];
    if (item.title.trim()) result[value] = { title: item.title.trim(), description: item.description.trim() || null };
  }
  return result;
}

export function questionTranslationsFrom(
  words: QuestionWords,
): Partial<Record<TranslationLanguage, QuestionTranslation>> {
  const result: Partial<Record<TranslationLanguage, QuestionTranslation>> = {};
  for (const { value } of translationLanguages) {
    const item = words[value];
    if (item.label.trim()) {
      result[value] = {
        label: item.label.trim(),
        helpText: item.helpText.trim() || null,
        placeholder: item.placeholder.trim() || null,
      };
    }
  }
  return result;
}

export const languageName = (language: TranslationLanguage) =>
  translationLanguages.find((item) => item.value === language)?.label ?? language;
