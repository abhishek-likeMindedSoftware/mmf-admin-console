import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ApiError,
  EditOffcanvas,
  FormAlert,
  ReasonField,
  SelectField,
  TextAreaField,
  TextField,
  useErrorMessage,
} from '@mmf/shared';
import { useState } from 'react';
import { type FieldPath, useForm } from 'react-hook-form';
import { useLookupsQuery } from '@/api/adminApi';
import { useCreateOfferMutation } from '@/api/offersApi';
import { useStudentLookupQuery } from '@/api/profileTemplatesApi';
import { useInstitutionProgramsQuery } from '@/api/referenceApi';
import {
  GRANT_NAME_MAX,
  NOTE_MAX,
  type AddOfferForm,
  addOfferDefaults,
  addOfferSchema,
  toCreateOfferRequest,
} from './addOffer';

const FORM_ID = 'add-offer-form';
/** The student lookup needs at least this many characters (the API returns up to 10 matches). */
const SEARCH_MIN = 2;
const FORM_FIELDS = new Set<string>(Object.keys(addOfferDefaults));
const OFFER_TYPES = [
  { value: 'DirectAdmission', label: 'Direct admission' },
  { value: 'AdditionalStepRequired', label: 'Additional step required' },
];

export interface AddOfferOffcanvasProps {
  /** Called with the new offer's id once it is saved. */
  onCreated: (offerId: string) => void;
  onClose: () => void;
}

/** A whole-dollar input; the amounts are sample figures. */
const amountProps = { type: 'text', inputMode: 'numeric', autoComplete: 'off', maxLength: 7 } as const;

/** Add Offer: one offer typed in by hand, checked like an offer file row, with the reason the audit log keeps. */
export function AddOfferOffcanvas({ onCreated, onClose }: AddOfferOffcanvasProps) {
  const messageFor = useErrorMessage();
  const lookups = useLookupsQuery();
  const [create, created] = useCreateOfferMutation();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const matches = useStudentLookupQuery(query, { skip: query.length < SEARCH_MIN });
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<AddOfferForm>({
    resolver: zodResolver(addOfferSchema),
    defaultValues: { ...addOfferDefaults, termCode: lookups.data?.terms[0]?.code ?? '' },
  });
  const institutionCode = watch('institutionCode');
  const offerType = watch('offerType');
  const programs = useInstitutionProgramsQuery(institutionCode, { skip: institutionCode === '' });

  const onSubmit = handleSubmit(async (values) => {
    const response = await create(toCreateOfferRequest(values));
    if (!('error' in response)) {
      onCreated(response.data.id);
      return;
    }
    const problem = response.error as ApiError;
    for (const [key, messages] of Object.entries(problem.fieldErrors)) {
      const name = key.charAt(0).toLowerCase() + key.slice(1);
      if (FORM_FIELDS.has(name) && messages[0]) setError(name as FieldPath<AddOfferForm>, { message: messages[0] });
    }
  });

  return (
    <EditOffcanvas
      open
      title="Add Offer"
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
            disabled={created.isLoading}
            aria-busy={created.isLoading}
          >
            Add offer
          </button>
        </>
      }
    >
      <p>
        Adds one offer to the term&apos;s published offer file. The student gets an in-app message. Costs are sample
        figures in whole dollars. The next offer file for the term replaces this offer unless it lists the student and
        college.
      </p>
      <FormAlert message={created.error ? messageFor(created.error) : undefined} />
      <form
        role="search"
        className="mb-3"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(search.trim());
        }}
      >
        <TextField
          label="Find the student"
          hint="Name or the last 4 digits of the SASID."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          append={
            <button type="submit" className="btn btn-outline-primary">
              Search
            </button>
          }
        />
      </form>
      <form id={FORM_ID} noValidate onSubmit={(event) => void onSubmit(event)}>
        <fieldset className="mb-3" aria-describedby={errors.studentId ? 'add-offer-student-error' : undefined}>
          <legend className="form-label fw-semibold fs-6">Student</legend>
          <div aria-live="polite">
            {matches.isFetching ? (
              <p className="text-secondary">Searching…</p>
            ) : query.length < SEARCH_MIN ? (
              <p className="text-secondary">Search for the student above.</p>
            ) : !matches.data || matches.data.length === 0 ? (
              <p className="text-secondary">No students match.</p>
            ) : (
              matches.data.map((match) => (
                <div key={match.studentId} className="form-check">
                  <input
                    id={`add-offer-student-${match.studentId}`}
                    className="form-check-input"
                    type="radio"
                    value={match.studentId}
                    {...register('studentId')}
                  />
                  <label className="form-check-label" htmlFor={`add-offer-student-${match.studentId}`}>
                    {match.lastName}, {match.firstName}
                    <span className="text-secondary"> · SASID ending {match.sasidLast4}</span>
                  </label>
                </div>
              ))
            )}
          </div>
          {errors.studentId && (
            <div id="add-offer-student-error" className="invalid-feedback d-block">
              {errors.studentId.message}
            </div>
          )}
        </fieldset>
        <SelectField
          label="College"
          placeholder={lookups.isLoading ? 'Loading colleges' : 'Choose a college'}
          options={(lookups.data?.institutions ?? []).map((college) => ({ value: college.code, label: college.shortName }))}
          error={errors.institutionCode?.message}
          {...register('institutionCode')}
        />
        <SelectField
          label="Program"
          hint="Leave empty for an offer to the college."
          placeholder="No program"
          disabled={institutionCode === ''}
          options={(programs.data ?? []).map((program) => ({ value: program.code, label: program.name }))}
          error={errors.programCode?.message}
          {...register('programCode')}
        />
        <SelectField
          label="Term"
          placeholder={lookups.isLoading ? 'Loading terms' : 'Choose a term'}
          options={(lookups.data?.terms ?? []).map((term) => ({ value: term.code, label: term.name }))}
          error={errors.termCode?.message}
          {...register('termCode')}
        />
        <SelectField label="Offer type" options={OFFER_TYPES} error={errors.offerType?.message} {...register('offerType')} />
        {offerType === 'AdditionalStepRequired' && (
          <TextAreaField
            label="Additional step"
            hint="What the student must do before they can claim."
            maxLength={NOTE_MAX}
            error={errors.additionalStepNote?.message}
            {...register('additionalStepNote')}
          />
        )}

        <fieldset className="mb-3">
          <legend className="fw-semibold fs-6">Cost of attendance for one year (sample figures)</legend>
          <TextField label="Tuition" {...amountProps} error={errors.tuition?.message} {...register('tuition')} />
          <TextField label="Mandatory fees" {...amountProps} error={errors.mandatoryFees?.message} {...register('mandatoryFees')} />
          <TextField
            label="Housing"
            hint="Leave empty when the college has no housing."
            {...amountProps}
            error={errors.housing?.message}
            {...register('housing')}
          />
          <TextField
            label="Meals"
            hint="Leave empty when the college has no meal plan."
            {...amountProps}
            error={errors.meals?.message}
            {...register('meals')}
          />
          <TextField label="Books and supplies" {...amountProps} error={errors.booksAndSupplies?.message} {...register('booksAndSupplies')} />
          <TextField label="Transportation" {...amountProps} error={errors.transportation?.message} {...register('transportation')} />
          <TextField label="Personal" {...amountProps} error={errors.personal?.message} {...register('personal')} />
        </fieldset>

        <fieldset className="mb-3">
          <legend className="fw-semibold fs-6">Grants in the offer (estimates)</legend>
          <TextField label="Federal Pell Grant" {...amountProps} error={errors.pell?.message} {...register('pell')} />
          <TextField label="MASSGrant Plus" {...amountProps} error={errors.massGrantPlus?.message} {...register('massGrantPlus')} />
          <TextField label="College grant" {...amountProps} error={errors.institutionalGrant?.message} {...register('institutionalGrant')} />
          <TextField
            label="Other grant name"
            autoComplete="off"
            maxLength={GRANT_NAME_MAX}
            error={errors.otherGrantName?.message}
            {...register('otherGrantName')}
          />
          <TextField label="Other grant amount" {...amountProps} error={errors.otherGrantAmount?.message} {...register('otherGrantAmount')} />
        </fieldset>

        <ReasonField error={errors.reason?.message} {...register('reason')} />
      </form>
    </EditOffcanvas>
  );
}
