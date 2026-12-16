import { useEffect, useRef, useState } from 'react';

/** How long "Copied" stays on the button. */
const COPIED_MS = 2000;

/** Copies `value` to the clipboard. Announces the result to screen readers; says so when the browser refuses. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), COPIED_MS);
  };

  return (
    <>
      <button type="button" className="btn btn-outline-primary btn-sm text-nowrap" aria-label={label} onClick={() => void copy()}>
        <i className={`bi ${state === 'copied' ? 'bi-check2' : 'bi-clipboard'} me-1`} aria-hidden="true" />
        {state === 'copied' ? 'Copied' : 'Copy'}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy did not work here. Select the text and copy it yourself.' : ''}
      </span>
    </>
  );
}
