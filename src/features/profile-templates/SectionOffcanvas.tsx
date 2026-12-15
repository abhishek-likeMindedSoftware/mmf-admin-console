import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckboxField,
  EditOffcanvas,
  FormAlert,
  type ProfileSectionAdminDto,
  type ProfileTemplateDetailDto,
  ReasonField,
  type SaveProfileSectionRequest,
  SelectField,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  useCreateProfileSectionMutation,
  useProfileSectionsQuery,
  useUpdateProfileSectionMutation,
  useUpdateProfileTemplateMutation,
} from '@/api/profileTemplatesApi';
import { toKey } from './labels';
import { KEY_MAX, MAX_ENTRIES_LIMIT, NAME_MAX, type SectionForm, sectionSchema, TEXT_MAX } from './schemas';
import { placedSectionIds, templateBody } from './templateBody';
import { TranslationTabs } from './TranslationTabs';
import { languageName, sectionTranslationsFrom, sectionWordsOf } from './translations';

const FORM_ID = 'section-form';

type Mode = 'library' | 'new';

export interface SectionOffcanvasProps {
  /** The draft to place a new or picked top-level section on; null in the Section Library. */
  template: ProfileTemplateDetailDto | null;
  /** The section to edit; null adds one. */
  section: ProfileSectionAdminDto | null;
  /** Adding a sub-section under this top-level section. */
  parent: ProfileSectionAdminDto | null;
  /** Called with the new, picked or edited section's id, to select it. */
  onDone: (sectionId: string) => void;
  onClose: () => void;
}

const entriesText = (value: number | null) => (value === null ? '' : String(value));
const entriesValue = (text: string) => (text === '' ? null : Number(text));

/**
 * Add a section (to a draft from the library or new, or to the library), add a sub-section, or edit a section's details,
 * translations and Active switch. Sections are shared: an edit shows in every template that places the section.
 */
export function SectionOffcanvas({ template, section, parent, onDone, onClose }: SectionOffcanvasProps) {
  const canPick = !!template && !section && !parent;
  const [mode, setMode] = useState<Mode>(canPick ? 'library' : 'new');
  const [picked, setPicked] = useState('');
  const library = useProfileSectionsQuery(undefined, { skip: !canPick });
  const [createSection, created] = useCreateProfileSectionMutation();
  const [updateSection, updated] = useUpdateProfileSectionMutation();
  const [updateTemplate, placed] = useUpdateProfileTemplateMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error ?? placed.error;
  const busy = created.isLoading || updated.isLoading || placed.isLoading;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<SectionForm>({
    resolver: zodResolver(sectionSchema),
    defaultValues: {
      sectionKey: section?.sectionKey ?? '',
      title: section?.title ?? '',
      description: section?.description ?? '',
      isRepeatable: section?.isRepeatable ?? false,
      minEntries: entriesText(section?.minEntries ?? null),
      maxEntries: entriesText(section?.maxEntries ?? null),
      isActive: section?.isActive ?? true,
      translations: sectionWordsOf(section),
      reason: '',
    },
  });

  const title = watch('title');
  const isRepeatable = watch('isRepeatable');
  const words = watch('translations');
  useEffect(() => {
    if (!section && !getFieldState('sectionKey').isDirty) setValue('sectionKey', toKey(title));
  }, [title, section, getFieldState, setValue]);

  const placedIds = template ? placedSectionIds(template) : [];
  const available = (library.data?.items ?? []).filter(
    (item) => item.parentSectionId === null && item.isActive && !placedIds.includes(item.id),
  );

  const placeOnTemplate = async (sectionId: string) => {
    if (!template) return;
    const response = await updateTemplate({ id: template.id, body: templateBody(template, [...placedIds, sectionId]) });
    if (!('error' in response)) onDone(sectionId);
  };

  const onSubmit = handleSubmit(async (values) => {
    const item: SaveProfileSectionRequest['item'] = {
      sectionKey: values.sectionKey,
      title: values.title,
      description: values.description || null,
      parentSectionId: section?.parentSectionId ?? parent?.id ?? null,
      isRepeatable: values.isRepeatable,
      minEntries: values.isRepeatable ? entriesValue(values.minEntries) : null,
      maxEntries: values.isRepeatable ? entriesValue(values.maxEntries) : null,
      rules: section?.rules ?? null,
      sortOrder: section?.sortOrder ?? 0,
      isActive: values.isActive,
      translations: sectionTranslationsFrom(values.translations),
      questions: section?.questions ?? [],
    };
    if (section) {
      const response = await updateSection({ id: section.id, body: { item, reason: values.reason } });
      if (!('error' in response)) onDone(section.id);
      return;
    }
    const response = await createSection({ item, reason: values.reason });
    if (!('data' in response) || !response.data) return;
    if (template && !parent) await placeOnTemplate(response.data.id);
    else onDone(response.data.id);
  });

  const heading = section ? `Edit ${section.title}` : parent ? `Add a sub-section to ${parent.title}` : 'Add section';
  const sharedWith = (section?.usedInTemplates ?? []).filter((use) => use.id !== template?.id);

  return (
    <EditOffcanvas
      open
      title={heading}
      onClose={onClose}
      width={640}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          {mode === 'library' ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !picked}
              aria-busy={busy}
              onClick={() => void placeOnTemplate(picked)}
            >
              Add section
            </button>
          ) : (
            <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
              {section ? 'Save section' : 'Add section'}
            </button>
          )}
        </>
      }
    >
      {canPick && (
        <fieldset className="mb-3">
          <legend className="form-label fw-semibold fs-6">Where from</legend>
          <div className="form-check">
            <input
              id="section-mode-library"
              type="radio"
              className="form-check-input"
              name="section-mode"
              checked={mode === 'library'}
              onChange={() => setMode('library')}
            />
            <label htmlFor="section-mode-library" className="form-check-label">
              A section from the library
            </label>
          </div>
          <div className="form-check">
            <input
              id="section-mode-new"
              type="radio"
              className="form-check-input"
              name="section-mode"
              checked={mode === 'new'}
              onChange={() => setMode('new')}
            />
            <label htmlFor="section-mode-new" className="form-check-label">
              A new section
            </label>
          </div>
        </fieldset>
      )}
      {sharedWith.length > 0 && (
        <p className="alert alert-warning">
          This section is shared. Changes also show in{' '}
          {sharedWith.map((use) => `${use.code} v${String(use.version)} (${use.status.toLowerCase()})`).join(', ')}.
        </p>
      )}
      <FormAlert message={error ? messageFor(error) : undefined} />
      {mode === 'library' ? (
        <SelectField
          label="Section"
          placeholder={available.length ? 'Choose a section' : 'Every library section is already placed'}
          options={available.map((item) => ({ value: item.id, label: `${item.title} (${item.sectionKey})` }))}
          value={picked}
          onChange={(event) => setPicked(event.target.value)}
        />
      ) : (
        <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
          <TextField label="Title" maxLength={NAME_MAX} error={errors.title?.message} {...register('title')} />
          <TextField
            label="Key"
            hint="Used in rules and exports. Cannot change later."
            maxLength={KEY_MAX}
            readOnly={!!section}
            className="font-monospace"
            error={errors.sectionKey?.message}
            {...register('sectionKey')}
          />
          <TextAreaField
            label="Description"
            hint="Shown under the title in the portal."
            rows={2}
            maxLength={TEXT_MAX}
            error={errors.description?.message}
            {...register('description')}
          />
          <CheckboxField
            label="People can add more than one entry"
            hint="For example one entry per brother or sister in college. Cannot hold record fields or file uploads."
            {...register('isRepeatable')}
          />
          {isRepeatable && (
            <div className="row g-3">
              <div className="col-6">
                <TextField
                  label="Fewest entries"
                  inputMode="numeric"
                  hint="Empty means 1."
                  error={errors.minEntries?.message}
                  {...register('minEntries')}
                />
              </div>
              <div className="col-6">
                <TextField
                  label="Most entries"
                  inputMode="numeric"
                  hint={`Up to ${String(MAX_ENTRIES_LIMIT)}.`}
                  error={errors.maxEntries?.message}
                  {...register('maxEntries')}
                />
              </div>
            </div>
          )}
          {section && (
            <CheckboxField
              asSwitch
              label="Active"
              hint="An inactive section is left out of every form. It cannot be turned off while a published template uses it."
              {...register('isActive')}
            />
          )}
          <h3 className="h6 fw-semibold mt-4">Translations</h3>
          <TranslationTabs isMissing={(language) => !words[language].title.trim()}>
            {(language) => (
              <>
                <TextField
                  label={`Title (${languageName(language)})`}
                  maxLength={NAME_MAX}
                  error={errors.translations?.[language]?.title?.message}
                  {...register(`translations.${language}.title`)}
                />
                <TextAreaField
                  label={`Description (${languageName(language)})`}
                  rows={2}
                  maxLength={TEXT_MAX}
                  error={errors.translations?.[language]?.description?.message}
                  {...register(`translations.${language}.description`)}
                />
              </>
            )}
          </TranslationTabs>
          <ReasonField error={errors.reason?.message} {...register('reason')} />
        </form>
      )}
    </EditOffcanvas>
  );
}
