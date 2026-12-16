import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckboxGroup,
  EditOffcanvas,
  FormAlert,
  type ReportBuilderQuery,
  type SavedReportDto,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { Controller, useForm } from 'react-hook-form';
import { useCreateSavedReportMutation, useUpdateSavedReportMutation } from '@/api/reportBuilderApi';
import { SAVED_NAME_MAX, type SaveReportForm, saveReportSchema, SHARE_ROLES } from './reportBuilder';

const FORM_ID = 'save-report-form';

export interface SaveReportOffcanvasProps {
  definition: ReportBuilderQuery;
  /** The saved report to change; null saves a new one (also "Save as new"). */
  report: SavedReportDto | null;
  /** DHE staff can share with roles; a college user's reports stay private. */
  canShare: boolean;
  onSaved: (report: SavedReportDto) => void;
  onClose: () => void;
}

/** Name a report builder definition and, for DHE staff, share it with roles. */
export function SaveReportOffcanvas({ definition, report, canShare, onSaved, onClose }: SaveReportOffcanvasProps) {
  const [createReport, created] = useCreateSavedReportMutation();
  const [updateReport, updated] = useUpdateSavedReportMutation();
  const messageFor = useErrorMessage();
  const error = created.error ?? updated.error;
  const busy = created.isLoading || updated.isLoading;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SaveReportForm>({
    resolver: zodResolver(saveReportSchema),
    defaultValues: { name: report?.name ?? '', sharedWithRoles: report?.sharedWithRoles ?? [] },
  });

  const onSubmit = handleSubmit(async (values) => {
    const body = { name: values.name, definition, sharedWithRoles: canShare ? values.sharedWithRoles : [] };
    const response = report ? await updateReport({ id: report.id, body }) : await createReport(body);
    if (response.data) onSaved(response.data);
  });

  return (
    <EditOffcanvas
      open
      title={report ? `Save changes to ${report.name}` : 'Save report'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {report ? 'Save changes' : 'Save report'}
          </button>
        </>
      }
    >
      <FormAlert message={error ? messageFor(error) : undefined} />
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField label="Report name" maxLength={SAVED_NAME_MAX} error={errors.name?.message} {...register('name')} />
        {canShare ? (
          <Controller
            control={control}
            name="sharedWithRoles"
            render={({ field }) => (
              <CheckboxGroup
                legend="Share with"
                hint="People with these roles can open and run the report. Only you can change or delete it."
                options={SHARE_ROLES}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        ) : (
          <p className="text-secondary">Only you can see this report.</p>
        )}
      </form>
    </EditOffcanvas>
  );
}
