import type { ConsoleEnvironment } from '@mmf/shared';

/** A small pill after the app name ("Development", "Demo" or "Test"), so nobody mistakes it for production. */
export function EnvironmentBadge({ environment }: { environment: ConsoleEnvironment }) {
  if (environment === 'Production') return null;
  return (
    <span className="mmf-env-badge">
      {environment}
      <span className="visually-hidden"> environment</span>
    </span>
  );
}
