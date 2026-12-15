import { useState } from 'react';
import type { TemporaryPasswordDto } from '@mmf/shared';

export interface TemporaryPasswordNoticeProps {
  result: TemporaryPasswordDto;
  heading: string;
}

/**
 * The temporary password after a user is added or their password is reset. Shown once (DHE_CONSOLE_PLAN.md section
 * 11, Users): the API never returns it again.
 */
export function TemporaryPasswordNotice({ result, heading }: TemporaryPasswordNoticeProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard
      .writeText(result.temporaryPassword)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  return (
    <div className="alert alert-success mb-0" role="status">
      <h3 className="h6 fw-semibold">{heading}</h3>
      <p className="mb-2">
        Temporary password for <strong>{result.user.email}</strong>:
      </p>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
        <code className="fs-5 text-body bg-white border rounded px-2 py-1 user-select-all">
          {result.temporaryPassword}
        </code>
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={copy}>
          <i className="bi bi-clipboard me-1" aria-hidden="true" />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="small mb-0">
        Share this securely. It will not be shown again. They choose their own password the first time they sign in.
      </p>
    </div>
  );
}
