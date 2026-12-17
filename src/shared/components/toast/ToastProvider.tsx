import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastContext, type ToastApi, type ToastOptions, type ToastTone } from './toastContext';

/** How long a toast stays, by tone. Errors stay longer because they usually need to be read and acted on. */
const DURATION_MS: Record<ToastTone, number> = { success: 5000, info: 6000, warning: 8000, danger: 10000 };
/** The most toasts on screen at once; the oldest goes first. */
const MAX_TOASTS = 4;

const ICONS: Record<ToastTone, string> = {
  success: 'bi-check-circle-fill',
  info: 'bi-info-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
  danger: 'bi-x-octagon-fill',
};

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
  title?: string;
  durationMs: number;
}

function ToastCard({ item, dismissLabel, onClose }: { item: ToastItem; dismissLabel: string; onClose: (id: number) => void }) {
  const timer = useRef<number | undefined>(undefined);
  const { id, durationMs } = item;

  const start = useCallback(() => {
    window.clearTimeout(timer.current);
    if (durationMs > 0) timer.current = window.setTimeout(() => onClose(id), durationMs);
  }, [durationMs, id, onClose]);
  const pause = () => window.clearTimeout(timer.current);

  useEffect(() => {
    start();
    return pause;
  }, [start]);

  return (
    <div
      className={`mmf-toast mmf-toast-${item.tone}`}
      role={item.tone === 'danger' ? 'alert' : 'status'}
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
    >
      <i className={`bi ${ICONS[item.tone]} mmf-toast-icon`} aria-hidden="true" />
      <div className="mmf-toast-body">
        {item.title && <strong className="d-block">{item.title}</strong>}
        <span>{item.message}</span>
      </div>
      <button type="button" className="btn-close mmf-toast-close" aria-label={dismissLabel} onClick={() => onClose(id)} />
    </div>
  );
}

/** Shows the app's transient feedback (saved, failed, warning, info) in one place. Use `useToast()` to raise one. */
export function ToastProvider({ children, dismissLabel = 'Dismiss' }: { children: ReactNode; dismissLabel?: string }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const close = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), []);

  const api = useMemo<ToastApi>(() => {
    const show = (tone: ToastTone, message: string, options?: ToastOptions) => {
      nextId.current += 1;
      const item: ToastItem = {
        id: nextId.current,
        tone,
        message,
        title: options?.title,
        durationMs: options?.durationMs ?? DURATION_MS[tone],
      };
      setItems((current) => [...current, item].slice(-MAX_TOASTS));
    };
    return {
      success: (message, options) => show('success', message, options),
      error: (message, options) => show('danger', message, options),
      warning: (message, options) => show('warning', message, options),
      info: (message, options) => show('info', message, options),
    };
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="mmf-toast-viewport">
        {items.map((item) => (
          <ToastCard key={item.id} item={item} dismissLabel={dismissLabel} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
