import { DateText, type MayaState, PageHeader, type ResetDemoResultDto, SectionCard, useErrorMessage } from '@mmf/shared';
import { useState } from 'react';
import { baseApi } from '@/api/baseApi';
import { useResetDemoMutation } from '@/api/demoApi';
import { useAppDispatch } from '@/app/hooks';
import { paths } from '@/app/paths';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';

const STATES: { value: MayaState; label: string; hint: string }[] = [
  { value: 'fresh', label: 'Maya has not claimed', hint: 'The demo script starts here: Maya compares her offers and claims Salem State.' },
  {
    value: 'claimed',
    label: 'Maya claimed Salem State',
    hint: 'Her claim is submitted with her guardian’s consent and delivered, ready for Dana to acknowledge.',
  },
];

/**
 * `/demo/reset` Reset Demo (DHE_CONSOLE_PLAN.md section 11, C9; Program Administrators, Development and Demo only): puts the
 * personas back where the demo script starts, so it can run again.
 */
export function ResetDemoPage() {
  const dispatch = useAppDispatch();
  const messageFor = useErrorMessage();
  const [reset, resetting] = useResetDemoMutation();
  const [mayaState, setMayaState] = useState<MayaState>('fresh');
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ResetDemoResultDto | null>(null);

  const onReset = async () => {
    setResult(null);
    const response = await reset({ mayaState });
    if (response.data) {
      setConfirming(false);
      setResult(response.data);
      // Every page may now show old data: drop the whole cache so each page reads the database again.
      dispatch(baseApi.util.resetApiState());
    }
  };

  return (
    <>
      <PageHeader
        title="Reset Demo"
        subtitle="Put the demo personas back where the demo script starts, so it can run again."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Reset Demo' }]}
      />
      <div className="row g-4">
        <div className="col-lg-7">
          <SectionCard title="What the reset does">
            <ul className="mb-4">
              <li>Removes every claim of Maya Santos, Jordan Pierre and Lin Chen, with their deliveries and consents.</li>
              <li>Unlinks Jordan&apos;s account, so he can answer the identity questions again.</li>
              <li>Locks Lin&apos;s record again and reopens WQ-1042 for Luis.</li>
              <li>Puts the claim next steps content back to version 2.</li>
            </ul>
            <p className="text-secondary">
              Removed records are kept as deleted, and the reset is in the audit log. Other students, offer files and the outbox are
              left as they are.
            </p>
            <fieldset className="mb-3">
              <legend className="fs-6 fw-semibold">Where Maya starts</legend>
              {STATES.map((state) => (
                <div key={state.value} className="form-check mb-2">
                  <input
                    id={`maya-${state.value}`}
                    className="form-check-input"
                    type="radio"
                    name="maya-state"
                    value={state.value}
                    checked={mayaState === state.value}
                    aria-describedby={`maya-${state.value}-hint`}
                    onChange={() => setMayaState(state.value)}
                  />
                  <label htmlFor={`maya-${state.value}`} className="form-check-label">
                    {state.label}
                  </label>
                  <div id={`maya-${state.value}-hint`} className="form-text mt-0">
                    {state.hint}
                  </div>
                </div>
              ))}
            </fieldset>
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
              Reset the demo
            </button>
          </SectionCard>
        </div>
        <div className="col-lg-5">
          <SectionCard title="Last reset">
            <div role="status" aria-live="polite">
              {result ? (
                <>
                  <p className="fw-semibold">
                    Reset at <DateText value={result.resetAt} />.
                  </p>
                  <ul className="mb-0">
                    {result.changes.map((change) => (
                      <li key={change}>{change}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-secondary mb-0">Not reset in this session.</p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>
      {confirming && (
        <ConfirmOffcanvas
          title="Reset the demo"
          confirmLabel="Reset"
          busy={resetting.isLoading}
          error={resetting.error ? messageFor(resetting.error) : undefined}
          onConfirm={() => void onReset()}
          onClose={() => setConfirming(false)}
        >
          <p className="mb-0">
            The personas go back to the start of the demo script, with Maya {mayaState === 'claimed' ? 'holding a delivered Salem State claim' : 'not claimed yet'}.
            Anyone running the demo now sees the change.
          </p>
        </ConfirmOffcanvas>
      )}
    </>
  );
}
