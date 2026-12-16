import {
  CheckboxField,
  CONFIG_LIMITS,
  NOT_ANSWERED_TYPES,
  type ProfileFieldType,
  SelectField,
  TextAreaField,
  TextField,
} from '@mmf/shared';
import { useEffect } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { fieldTypeHints, fieldTypeOptions, isChoiceType, toKey } from './labels';
import { QuestionSettings } from './QuestionSettings';
import { KEY_MAX, LABEL_MAX, PLACEHOLDER_MAX, type QuestionForm, TEXT_MAX } from './schemas';
import { TranslationTabs } from './TranslationTabs';
import { languageName } from './translations';

/** Types with no empty box to show an example in. */
const NO_PLACEHOLDER: ProfileFieldType[] = [
  'Date',
  'YesNo',
  'Toggle',
  'MultiChoice',
  'Ranking',
  'File',
  'Acknowledgement',
  'Address',
  'Matrix',
  'Content',
  'Display',
  'Calculation',
];

/** Types with a statement or text box above the settings. */
const statementLabels: Partial<Record<ProfileFieldType, string>> = {
  Acknowledgement: 'Statement to agree to',
  Signature: 'Statement to sign (optional)',
  Content: 'Text to show',
};

export interface QuestionFieldsProps {
  form: UseFormReturn<QuestionForm>;
  /** Editing a question that has answers: key, type and choices are locked. */
  lockedCore: boolean;
  /** Editing an existing question: the key no longer follows the wording. */
  editing: boolean;
  /** Placing in a repeating section: no file uploads. */
  repeatable?: boolean;
  /** Placing in a section: show "Required in this section". */
  showRequired?: boolean;
  /** Editing in the bank: show the Active switch. */
  showActive?: boolean;
}

/** The question's fields, shared by "Add a question" in the builder and the Question Bank. */
export function QuestionFields({
  form,
  lockedCore,
  editing,
  repeatable = false,
  showRequired = false,
  showActive = false,
}: QuestionFieldsProps) {
  const lookups = useLookupsQuery();
  const {
    register,
    watch,
    setValue,
    getFieldState,
    formState: { errors },
  } = form;
  const label = watch('label');
  const fieldType = watch('fieldType');
  const words = watch('translations');

  useEffect(() => {
    if (!editing && !getFieldState('questionKey').isDirty) setValue('questionKey', toKey(label));
  }, [label, editing, getFieldState, setValue]);

  const typeOptions = fieldTypeOptions.filter((option) => !repeatable || option.value !== 'File');
  const lockHint = lockedCore ? 'Locked: this question has answers. Create a new question instead.' : undefined;

  return (
    <>
      <TextField label="Question" maxLength={LABEL_MAX} error={errors.label?.message} {...register('label')} />
      <TextField
        label="Key"
        hint={lockHint ?? 'Used in rules, college deliveries and exports. Cannot change once answered.'}
        maxLength={KEY_MAX}
        readOnly={lockedCore}
        className="font-monospace"
        error={errors.questionKey?.message}
        {...register('questionKey')}
      />
      <SelectField
        label="Answer type"
        options={lockedCore ? typeOptions.filter((option) => option.value === fieldType) : typeOptions}
        hint={lockHint ?? fieldTypeHints[fieldType]}
        error={errors.fieldType?.message}
        {...register('fieldType')}
      />
      {isChoiceType(fieldType) && (
        <SelectField
          label="Choices"
          placeholder="Choose a list"
          hint={lockHint ?? 'Active lists from Reference Data > Lookup Categories; their values are in Lookups.'}
          options={(lookups.data?.choiceCategories ?? [])
            .filter((category) => !lockedCore || category.code === form.getValues('choiceCategory'))
            .map((category) => ({
              value: category.code,
              label: `${category.name} (${String(category.choices.length)})`,
            }))}
          error={errors.choiceCategory?.message}
          {...register('choiceCategory')}
        />
      )}
      {statementLabels[fieldType] && (
        <TextAreaField
          label={statementLabels[fieldType]}
          rows={3}
          maxLength={fieldType === 'Content' ? CONFIG_LIMITS.markdownMax : CONFIG_LIMITS.statementMax}
          error={errors.statement?.message}
          {...register('statement')}
        />
      )}
      <QuestionSettings form={form} />
      <TextAreaField
        label="Help text"
        hint="Optional. Shown under the question."
        rows={2}
        maxLength={TEXT_MAX}
        error={errors.helpText?.message}
        {...register('helpText')}
      />
      {!NO_PLACEHOLDER.includes(fieldType) && (
        <TextField
          label="Placeholder"
          hint="Optional. An example answer shown in the empty box."
          maxLength={PLACEHOLDER_MAX}
          error={errors.placeholder?.message}
          {...register('placeholder')}
        />
      )}
      {showRequired && !NOT_ANSWERED_TYPES.has(fieldType) && (
        <CheckboxField label="Required in this section" {...register('isRequired')} />
      )}
      <CheckboxField
        label="Send the answer to colleges"
        hint="Turn off to keep the answer for DHE only."
        {...register('includeInDelivery')}
      />
      {showActive && (
        <CheckboxField
          asSwitch
          label="Active"
          hint="An inactive question is left out of every form. It cannot be turned off while a published template uses it."
          {...register('isActive')}
        />
      )}
      <h3 className="h6 fw-semibold mt-4">Translations</h3>
      <TranslationTabs isMissing={(language) => !words[language].label.trim()}>
        {(language) => (
          <>
            <TextField
              label={`Question (${languageName(language)})`}
              maxLength={LABEL_MAX}
              error={errors.translations?.[language]?.label?.message}
              {...register(`translations.${language}.label`)}
            />
            <TextAreaField
              label={`Help text (${languageName(language)})`}
              rows={2}
              maxLength={TEXT_MAX}
              error={errors.translations?.[language]?.helpText?.message}
              {...register(`translations.${language}.helpText`)}
            />
            {!NO_PLACEHOLDER.includes(fieldType) && (
              <TextField
                label={`Placeholder (${languageName(language)})`}
                maxLength={PLACEHOLDER_MAX}
                error={errors.translations?.[language]?.placeholder?.message}
                {...register(`translations.${language}.placeholder`)}
              />
            )}
          </>
        )}
      </TranslationTabs>
    </>
  );
}
