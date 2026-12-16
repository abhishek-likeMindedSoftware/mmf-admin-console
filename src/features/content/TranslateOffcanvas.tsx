import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  type ContentDetailDto,
  type ContentType,
  EditOffcanvas,
  FormAlert,
  SelectField,
  useErrorMessage,
} from '@mmf/shared';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTranslateContentMutation } from '@/api/contentApi';
import { useLanguages } from './useLanguages';

const FORM_ID = 'translate-content-form';
const schema = z.object({ language: z.string().min(1, 'Choose a language.') });
type TranslateForm = z.infer<typeof schema>;

export interface TranslateOffcanvasProps {
  type: ContentType;
  item: ContentDetailDto;
  /** Called with the new draft. */
  onDone: (draft: ContentDetailDto) => void;
  onClose: () => void;
}

/** Add translation: a draft copy of this version in a language the item does not have yet. */
export function TranslateOffcanvas({ type, item, onDone, onClose }: TranslateOffcanvasProps) {
  const messageFor = useErrorMessage();
  const { languages, isLoading } = useLanguages();
  const [translate, translated] = useTranslateContentMutation();
  const taken = new Set([item.language, ...item.otherLanguages]);
  const options = languages.filter((language) => !taken.has(language.code));
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TranslateForm>({ resolver: zodResolver(schema), defaultValues: { language: '' } });

  const onSubmit = handleSubmit(async ({ language }) => {
    const response = await translate({ type, id: item.id, body: { language } });
    if (!('error' in response)) {
      onDone(response.data);
      return;
    }
    const message = (response.error as ApiError).fieldErrors.language?.[0];
    if (message) setError('language', { message });
  });

  return (
    <EditOffcanvas
      open
      title={`Add a translation of ${item.key}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="btn btn-primary"
            disabled={translated.isLoading}
            aria-busy={translated.isLoading}
          >
            Add translation
          </button>
        </>
      }
    >
      <p>
        This makes a draft in the new language with a copy of this text. Translate it, then publish it. Until then,
        students who use that language see the English version.
      </p>
      <FormAlert message={translated.error ? messageFor(translated.error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <SelectField
          label="Language"
          placeholder={isLoading ? 'Loading languages' : 'Choose a language'}
          options={options.map((language) => ({ value: language.code, label: language.label }))}
          error={errors.language?.message}
          {...register('language')}
        />
      </form>
    </EditOffcanvas>
  );
}
