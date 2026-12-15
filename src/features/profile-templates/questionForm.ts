import type { ProfileQuestionAdminDto, SaveProfileQuestionRequest } from '@mmf/shared';
import { isChoiceType } from './labels';
import { configFrom, settingsFrom } from './questionConfig';
import type { QuestionForm } from './schemas';
import { questionTranslationsFrom, questionWordsOf } from './translations';

/** The form's starting values for a new question, or for editing one from the bank. */
export const questionDefaults = (question: ProfileQuestionAdminDto | null): QuestionForm => ({
  questionKey: question?.questionKey ?? '',
  label: question?.label ?? '',
  helpText: question?.helpText ?? '',
  placeholder: question?.placeholder ?? '',
  fieldType: question?.fieldType ?? 'ShortText',
  choiceCategory: question?.choiceCategory ?? '',
  statement: question?.config.statement ?? question?.config.markdown ?? '',
  settings: settingsFrom(question?.config),
  includeInDelivery: question?.includeInDelivery ?? true,
  isRequired: false,
  isActive: question?.isActive ?? true,
  translations: questionWordsOf(question),
  reason: '',
});

/** The save request's question from the form: the settings that apply to its type, and nothing else. */
export function questionItemFrom(values: QuestionForm): SaveProfileQuestionRequest['item'] {
  return {
    questionKey: values.questionKey,
    label: values.label,
    helpText: values.helpText || null,
    placeholder: values.placeholder || null,
    fieldType: values.fieldType,
    choiceCategory: isChoiceType(values.fieldType) ? values.choiceCategory : null,
    config: configFrom(values),
    includeInDelivery: values.includeInDelivery,
    isActive: values.isActive,
    translations: questionTranslationsFrom(values.translations),
  };
}
