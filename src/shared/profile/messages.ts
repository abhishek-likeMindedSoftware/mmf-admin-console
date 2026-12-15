import type { ProfileQuestionConfig, ProfileQuestionDto } from '../api/console-types';
import { formatDate } from '../format/dates';
import { formatNumber } from '../format/text';
import { TEXT_LIMITS } from './validate';

type Question = Pick<ProfileQuestionDto, 'fieldType'> & { config: ProfileQuestionConfig };

const amount = (question: Question, value: number) =>
  question.fieldType === 'Currency' ? `$${formatNumber(value)}` : formatNumber(value);

const lengthLimit = (question: Question) => {
  if (question.fieldType === 'ShortText') return question.config.maxLength ?? TEXT_LIMITS.shortTextMax;
  if (question.fieldType === 'LongText') return question.config.maxLength ?? TEXT_LIMITS.longTextMax;
  if (question.fieldType === 'Email') return TEXT_LIMITS.emailMax;
  if (question.fieldType === 'Signature') return TEXT_LIMITS.signatureMax;
  if (question.fieldType === 'Hidden') return TEXT_LIMITS.hiddenMax;
  return null;
};

/** What a person reads for an answer error code (profile-question-types.md section 3). */
export function answerErrorMessage(code: string, question: Question): string {
  const { config } = question;
  switch (code) {
    case 'required':
      return 'Answer this question.';
    case 'type':
      return 'This answer is not in the right form.';
    case 'tooShort':
      return `Use at least ${String(config.minLength ?? 0)} characters.`;
    case 'tooLong': {
      const limit = lengthLimit(question);
      return limit === null ? 'Part of this answer is too long.' : `Use ${formatNumber(limit)} characters or fewer.`;
    }
    case 'pattern':
      return config.patternMessage || 'Check the format.';
    case 'email':
      return 'Enter an email address like name@example.org.';
    case 'phone':
      return (config.phoneCountry ?? 'US') === 'US'
        ? 'Enter a 10-digit US phone number.'
        : 'Enter the number with its country code, like +44 20 7123 4567.';
    case 'wholeNumber':
      return 'Enter a whole number.';
    case 'min':
      if (question.fieldType === 'Date') return `Enter ${formatDate(config.minDate ?? '')} or a later date.`;
      return `Enter ${amount(question, config.min ?? 0)} or more.`;
    case 'max':
      if (question.fieldType === 'Date') return `Enter ${formatDate(config.maxDate ?? '')} or an earlier date.`;
      return `Enter ${amount(question, config.max ?? 0)} or less.`;
    case 'step':
      return `Use steps of ${String(config.step ?? 1)}.`;
    case 'decimals':
      return `Use ${String(question.fieldType === 'Currency' ? 2 : (config.decimals ?? TEXT_LIMITS.defaultDecimals))} decimal places or fewer.`;
    case 'wholeDollars':
      return 'Enter whole dollars, without cents.';
    case 'year':
      return `Enter a four-digit year from ${String(TEXT_LIMITS.yearMin)} to ${String(TEXT_LIMITS.yearMax)}.`;
    case 'date':
      return 'Enter a real date.';
    case 'datePast':
      return config.dateRule === 'pastOrToday' ? 'Enter today or an earlier date.' : 'Enter a date in the past.';
    case 'dateFuture':
      return config.dateRule === 'todayOrFuture' ? 'Enter today or a later date.' : 'Enter a date in the future.';
    case 'choice':
      return 'Pick from the list.';
    case 'minSelections':
      return `Pick at least ${String(config.minSelections ?? 0)}.`;
    case 'maxSelections':
      return `Pick no more than ${String(config.maxSelections ?? 0)}.`;
    case 'maxItems':
      return `Rank no more than ${String(config.maxItems ?? 0)}.`;
    case 'mustBeChecked':
      return 'Check the box to continue.';
    case 'signature':
      return 'Type your full name exactly as it is on your record.';
    case 'address.line1':
      return 'Enter the street address.';
    case 'address.city':
      return 'Enter the city or town.';
    case 'address.state':
      return 'Pick a state.';
    case 'address.postalCode':
      return config.zipFormat === 'zip5' ? 'Enter a 5-digit ZIP code.' : 'Enter a ZIP code like 01841 or 01841-1234.';
    case 'matrix.cell':
      return 'Pick from the table.';
    case 'matrix.locked':
      return 'One of your choices is not available.';
    case 'matrix.row':
      return config.multiplePerRow === false ? 'Pick one in each row.' : 'Pick at least one in every row.';
    default:
      return 'Check this answer.';
  }
}
