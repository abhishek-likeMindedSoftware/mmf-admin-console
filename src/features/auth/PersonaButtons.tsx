import { Avatar, useErrorMessage } from '@mmf/shared';
import { useDemoPersonasQuery, useDemoSignInMutation } from '@/api/authApi';
import { env } from '@/config/env';

/**
 * One-click demo sign-in (Development and Demo only). Hidden when the app is not in demo mode or the API has demo off
 * (it answers 404).
 */
export function PersonaButtons() {
  const personas = useDemoPersonasQuery(undefined, { skip: !env.demo });
  const [demoSignIn, { isLoading, error, originalArgs }] = useDemoSignInMutation();
  const messageFor = useErrorMessage();

  if (!env.demo || !personas.data || personas.data.length === 0) return null;

  return (
    <section aria-labelledby="persona-heading">
      <h2 id="persona-heading" className="mmf-auth-divider">
        Demo sign-in
      </h2>
      <div aria-live="polite">{error && <div className="alert alert-danger py-2">{messageFor(error)}</div>}</div>
      <ul className="list-unstyled d-grid gap-2 mb-0">
        {personas.data.map((persona) => (
          <li key={persona.key}>
            <button
              type="button"
              className="mmf-persona-button"
              disabled={isLoading}
              aria-busy={isLoading && originalArgs === persona.key}
              onClick={() => void demoSignIn(persona.key)}
            >
              <Avatar name={persona.displayName} />
              <span className="min-w-0">
                <span className="d-block fw-semibold">Sign in as {persona.displayName}</span>
                <span className="d-block small text-secondary">{persona.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
