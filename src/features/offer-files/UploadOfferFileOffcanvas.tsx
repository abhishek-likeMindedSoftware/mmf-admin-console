import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  EditOffcanvas,
  FormAlert,
  SelectField,
  SubmitButton,
  TextField,
  type TermRef,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { OFFER_FILES_GRID_TAG, offerFilesApi, uploadOfferFile } from '@/api/offerFilesApi';
import { useAppDispatch } from '@/app/hooks';
import { paths } from '@/app/paths';
import { OFFER_FILE_EXTENSION, uploadProblem } from './offerFileLayout';

const FORM_ID = 'offer-file-upload-form';

const uploadSchema = z
  .object({
    termCode: z.string().min(1, 'Choose the term.'),
    file: z.custom<FileList | undefined>(),
  })
  .superRefine(({ file }, context) => {
    const problem = uploadProblem(file?.[0]);
    if (problem) context.addIssue({ code: 'custom', path: ['file'], message: problem });
  });
type UploadForm = z.infer<typeof uploadSchema>;

export interface UploadOfferFileOffcanvasProps {
  terms: TermRef[];
  onClose: () => void;
}

/** Uploads a new version of the offer file for a term; the API stores the original and opens the file page. */
export function UploadOfferFileOffcanvas({ terms, onClose }: UploadOfferFileOffcanvasProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const messageFor = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { termCode: terms.length === 1 ? (terms[0]?.code ?? '') : '' },
  });

  const onSubmit = async ({ termCode, file }: UploadForm) => {
    const chosen = file?.[0];
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadOfferFile(chosen, termCode);
      dispatch(offerFilesApi.util.invalidateTags([OFFER_FILES_GRID_TAG]));
      onClose();
      void navigate(paths.offerFile(uploaded.id));
    } catch (failure) {
      const apiError = failure as ApiError;
      const termMessage = apiError.fieldErrors.termCode?.[0];
      if (termMessage) setFieldError('termCode', { message: termMessage });
      else setError(apiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditOffcanvas
      open
      title="Upload an offer file"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <SubmitButton form={FORM_ID} className="btn btn-primary" pending={busy} pendingLabel="Uploading">
            Upload
          </SubmitButton>
        </>
      }
    >
      <p className="text-secondary">
        The file is stored as received. Nothing changes for students until you validate and publish it.
      </p>
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <SelectField
          label="Term"
          placeholder="Choose a term"
          options={terms.map((term) => ({ value: term.code, label: term.name }))}
          error={errors.termCode?.message}
          {...register('termCode')}
        />
        <TextField
          label="Offer file"
          type="file"
          accept={`${OFFER_FILE_EXTENSION},text/csv`}
          hint="A CSV file with the column headings set in Field Mappings, up to 20 MB."
          error={errors.file?.message}
          {...register('file')}
        />
      </form>
    </EditOffcanvas>
  );
}
