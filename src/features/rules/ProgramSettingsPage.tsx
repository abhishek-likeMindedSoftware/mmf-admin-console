import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  CheckboxField,
  CheckboxGroup,
  DateText,
  ErrorState,
  FormAlert,
  BusyIndicator,
  PageHeader,
  type ProgramSettingKey,
  type ProgramSettingsDto,
  type ProgramSettingsValues,
  SectionCard,
  TextField,
  ToneBadge,
  useErrorMessage,
} from '@mmf/shared';
import { type ReactNode, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useProgramSettingsQuery, useUpdateProgramSettingsMutation } from '@/api/settingsApi';
import { paths } from '@/app/paths';
import { useCan } from '@/auth/useCan';
import { ReasonOffcanvas } from '@/components/ReasonOffcanvas';
import { ClaimWindowCard } from './ClaimWindowCard';
import {
  formFieldFor,
  type ProgramSettingsForm,
  programSettingsSchema,
  SETTING_KEYS,
  SETTING_LABELS,
  SETTING_LIMITS,
  SETTINGS_SECTIONS,
  settingsFormValues,
  SUPPORT_EMAIL_MAX,
  SUPPORT_PHONE_MAX,
  SUPPORTED_UPLOAD_TYPES,
  toSettingsValues,
} from './programSettings';

const TITLE = 'Program Settings';
const BREADCRUMBS = [{ label: 'Content & Rules', to: paths.contentRules }, { label: TITLE }];

/**
 * `/rules/settings` (DHE_CONSOLE_PLAN.md section 11, C8): the program's settings in one form, in sections. Settings that are
 * still working assumptions carry an "Assumption" badge; Save asks for the reason the audit log keeps.
 */
export function ProgramSettingsPage() {
  const settings = useProgramSettingsQuery();
  const canEdit = useCan()('rules.manage');
  const [savedNotice, setSavedNotice] = useState(false);
  const data = settings.data;

  return (
    <>
      <PageHeader
        title={TITLE}
        breadcrumbs={BREADCRUMBS}
        subtitle={
          data &&
          (data.updatedAt ? (
            <>
              Last changed by {data.updatedBy ?? 'System'} on <DateText value={data.updatedAt} />
            </>
          ) : (
            'Not saved yet: these are the program defaults.'
          ))
        }
      />
      <FormAlert tone="success" message={savedNotice ? 'Program settings saved.' : undefined} />
      {settings.isLoading ? (
        <BusyIndicator label="Loading program settings" />
      ) : !data ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : (
        // A save brings a new updatedAt, so the form starts again from the saved values.
        <SettingsForm
          key={data.updatedAt ?? 'defaults'}
          settings={data}
          canEdit={canEdit}
          onSaved={() => setSavedNotice(true)}
          onEdit={() => setSavedNotice(false)}
        />
      )}
    </>
  );
}

interface SettingsFormProps {
  settings: ProgramSettingsDto;
  canEdit: boolean;
  onSaved: () => void;
  onEdit: () => void;
}

interface PendingSave {
  values: ProgramSettingsValues;
  changed: string[];
}

function SettingsForm({ settings, canEdit, onSaved, onEdit }: SettingsFormProps) {
  const messageFor = useErrorMessage();
  const [save, saved] = useUpdateProgramSettingsMutation();
  const [pending, setPending] = useState<PendingSave | null>(null);
  const [formError, setFormError] = useState<string>();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<ProgramSettingsForm>({
    resolver: zodResolver(programSettingsSchema),
    defaultValues: settingsFormValues(settings),
  });
  const assumptions = useWatch({ control, name: 'assumptionFields' });

  const onSubmit = handleSubmit((values) => {
    onEdit();
    setFormError(undefined);
    const changed = Object.keys(dirtyFields)
      .filter((key): key is ProgramSettingKey | 'assumptionFields' => key in SETTING_LABELS || key === 'assumptionFields')
      .map((key) => (key === 'assumptionFields' ? 'Working assumptions' : SETTING_LABELS[key]));
    setPending({ values: toSettingsValues(values), changed });
  });

  const confirm = async (reason: string) => {
    if (!pending) return;
    const response = await save({ settings: pending.values, reason });
    if (!('error' in response)) {
      setPending(null);
      onSaved();
      return;
    }

    // Field errors belong on their boxes: close the panel so they show.
    const problem = response.error as ApiError;
    let placed = false;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const field = formFieldFor(key);
      if (field && messages[0]) {
        setError(field, { message: messages[0] });
        placed = true;
      }
    }
    if (placed) {
      setPending(null);
      setFormError(messageFor(problem));
    }
  };

  /** The hint of a box: the "Assumption" badge when the setting is still a working assumption, then the help text. */
  const hint = (key: ProgramSettingKey, text?: string): ReactNode =>
    assumptions.includes(key) ? (
      <>
        <ToneBadge tone="warning" label="Assumption" /> {text}
      </>
    ) : (
      text
    );

  const numberField = (key: keyof typeof SETTING_LIMITS, text: string) => {
    const { min, max } = SETTING_LIMITS[key];
    return (
      <TextField
        label={SETTING_LABELS[key]}
        hint={hint(key, min === max ? text : `${text} ${String(min)} to ${String(max)}.`)}
        inputMode="numeric"
        autoComplete="off"
        readOnly={min === max}
        error={errors[key]?.message}
        {...register(key)}
      />
    );
  };

  const fields: Record<ProgramSettingKey, ReactNode> = {
    maxActiveClaims: numberField('maxActiveClaims', 'One spot per student; the database enforces it as well.'),
    allowWithdrawal: (
      <CheckboxField
        asSwitch
        label={SETTING_LABELS.allowWithdrawal}
        hint={hint('allowWithdrawal', 'Until the term change deadline (or the claim deadline when there is none). After that, students contact DHE.')}
        {...register('allowWithdrawal')}
      />
    ),
    allowClaimAfterWithdrawal: (
      <CheckboxField
        asSwitch
        label={SETTING_LABELS.allowClaimAfterWithdrawal}
        hint={hint('allowClaimAfterWithdrawal', 'When off, a student who withdrew contacts DHE to claim at another college.')}
        {...register('allowClaimAfterWithdrawal')}
      />
    ),
    allowChangeSelection: (
      <CheckboxField
        asSwitch
        label={SETTING_LABELS.allowChangeSelection}
        hint={hint('allowChangeSelection', 'Withdraw and start a claim at another college in one step, until the same deadline.')}
        {...register('allowChangeSelection')}
      />
    ),
    remindersEnabled: (
      <CheckboxField
        asSwitch
        label={SETTING_LABELS.remindersEnabled}
        hint={hint('remindersEnabled', 'Turn off to stop reminders without losing the reminder days.')}
        {...register('remindersEnabled')}
      />
    ),
    reminderDaysBeforeDeadline: (
      <TextField
        label={SETTING_LABELS.reminderDaysBeforeDeadline}
        hint={hint('reminderDaysBeforeDeadline', 'Separate days with commas, for example 30, 14, 3, 0 (0 is the deadline day).')}
        autoComplete="off"
        error={errors.reminderDaysBeforeDeadline?.message}
        {...register('reminderDaysBeforeDeadline')}
      />
    ),
    findRecordMaxAttempts: numberField('findRecordMaxAttempts', 'Then the help path shows and a work item is created.'),
    identityQuestionsPerSet: numberField('identityQuestionsPerSet', 'At least one is a school history question.'),
    identityMaxFailedSets: numberField('identityMaxFailedSets', 'Then the record locks and a work item is created.'),
    guardianConsentRequiredUnder18: (
      <CheckboxField
        asSwitch
        label={SETTING_LABELS.guardianConsentRequiredUnder18}
        hint={hint('guardianConsentRequiredUnder18', "A student under 18 needs a guardian's consent before submitting a claim.")}
        {...register('guardianConsentRequiredUnder18')}
      />
    ),
    inviteExpiryDays: numberField('inviteExpiryDays', 'Days before an unused invitation link stops working, for student link invitations and guardian invites.'),
    deliveryMaxAttempts: numberField('deliveryMaxAttempts', 'Then the delivery fails and a work item is created.'),
    uploadMaxMegabytes: numberField('uploadMaxMegabytes', 'Megabytes per file.'),
    allowedUploadTypes: (
      <Controller
        control={control}
        name="allowedUploadTypes"
        render={({ field }) => (
          <CheckboxGroup
            legend={SETTING_LABELS.allowedUploadTypes}
            hint={hint('allowedUploadTypes', 'Files are checked by their content as well as their name.')}
            options={SUPPORTED_UPLOAD_TYPES.map((type) => ({ value: type, label: type.toUpperCase() }))}
            value={field.value}
            onChange={field.onChange}
            error={errors.allowedUploadTypes?.message}
          />
        )}
      />
    ),
    supportPhone: (
      <TextField
        label={SETTING_LABELS.supportPhone}
        hint={hint('supportPhone')}
        type="tel"
        autoComplete="off"
        maxLength={SUPPORT_PHONE_MAX}
        error={errors.supportPhone?.message}
        {...register('supportPhone')}
      />
    ),
    supportEmail: (
      <TextField
        label={SETTING_LABELS.supportEmail}
        hint={hint('supportEmail')}
        type="email"
        autoComplete="off"
        maxLength={SUPPORT_EMAIL_MAX}
        error={errors.supportEmail?.message}
        {...register('supportEmail')}
      />
    ),
  };

  return (
    <>
      <ClaimWindowCard />
      <FormAlert message={formError} />
      <form noValidate aria-label={TITLE} onSubmit={(event) => void onSubmit(event)}>
        <fieldset disabled={!canEdit} className="border-0 p-0 m-0 min-w-0">
          <div className="row g-4">
            {SETTINGS_SECTIONS.map((section) => (
              <div key={section.title} className="col-12 col-xl-6">
                <SectionCard title={section.title} description={section.description} className="h-100">
                  {section.fields.map((key) => (
                    <div key={key}>{fields[key]}</div>
                  ))}
                </SectionCard>
              </div>
            ))}
            <div className="col-12">
              <SectionCard
                title="Working assumptions"
                description="Settings DHE has not confirmed yet. Each one shows an Assumption badge until it is cleared here."
              >
                <Controller
                  control={control}
                  name="assumptionFields"
                  render={({ field }) => (
                    <CheckboxGroup
                      legend="Still an assumption"
                      options={SETTING_KEYS.map((key) => ({ value: key, label: SETTING_LABELS[key] }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.assumptionFields?.message}
                    />
                  )}
                />
              </SectionCard>
            </div>
          </div>
          {canEdit && (
            <div className="d-flex flex-wrap gap-2 mt-4">
              <button type="submit" className="btn btn-primary" disabled={!isDirty}>
                Save changes
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={!isDirty}
                onClick={() => {
                  reset();
                  setFormError(undefined);
                }}
              >
                Undo changes
              </button>
            </div>
          )}
        </fieldset>
      </form>

      {pending && (
        <ReasonOffcanvas
          title="Save program settings"
          confirmLabel="Save settings"
          busy={saved.isLoading}
          error={saved.error ? messageFor(saved.error) : undefined}
          onConfirm={(reason) => void confirm(reason)}
          onClose={() => setPending(null)}
        >
          <p>The new settings apply at once to every student, guardian and college.</p>
          {pending.changed.length > 0 && (
            <>
              <p className="fw-semibold mb-1">Changing</p>
              <ul>
                {pending.changed.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </>
          )}
        </ReasonOffcanvas>
      )}
    </>
  );
}
