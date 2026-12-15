import { useId, useState } from 'react';
import { db, resetDb } from './db';
import { type DevControls, readControls, writeControls } from './devControls';
import { mockSession } from './session';

/** The mock control panel (DHE_CONSOLE_PLAN.md section 9.5). Exists only in mock builds. */
export default function DevPanel() {
  const [open, setOpen] = useState(false);
  const [controls, setControls] = useState<DevControls>(readControls);
  const panelId = useId();

  const update = (next: DevControls) => {
    writeControls(next);
    setControls(next);
  };

  const resetLink = db().lastResetLink;

  return (
    <aside className="mmf-dev-panel" aria-label="Mock control panel">
      {open && (
        <div id={panelId} className="card shadow mb-2">
          <div className="card-body small">
            <p className="fw-semibold mb-2">Mock API</p>
            <div className="form-check form-switch mb-2">
              <input
                id={`${panelId}-slow`}
                className="form-check-input"
                type="checkbox"
                role="switch"
                checked={controls.slowNetwork}
                onChange={(event) => update({ ...controls, slowNetwork: event.target.checked })}
              />
              <label className="form-check-label" htmlFor={`${panelId}-slow`}>
                Slow network (2 seconds)
              </label>
            </div>
            <div className="form-check form-switch mb-3">
              <input
                id={`${panelId}-fail`}
                className="form-check-input"
                type="checkbox"
                role="switch"
                checked={controls.failNextRequest}
                onChange={(event) => update({ ...controls, failNextRequest: event.target.checked })}
              />
              <label className="form-check-label" htmlFor={`${panelId}-fail`}>
                Next request fails with 500
              </label>
            </div>
            {resetLink && (
              <p className="mb-3">
                Last reset email: <a href={resetLink}>open the reset link</a>
              </p>
            )}
            <button
              type="button"
              className="btn btn-outline-danger btn-sm w-100"
              onClick={() => {
                resetDb();
                mockSession.clear();
                window.location.assign('/');
              }}
            >
              Reset mock data and sign out
            </button>
          </div>
        </div>
      )}
      <div className="text-end">
        <button
          type="button"
          className="btn btn-dark btn-sm"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen((value) => !value)}
        >
          <i className="bi bi-wrench-adjustable me-1" aria-hidden="true" />
          Mock API
        </button>
      </div>
    </aside>
  );
}
