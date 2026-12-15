import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

export type DropdownEntry =
  | { type: 'item'; key: string; label: string; icon?: string; onSelect: () => void; disabled?: boolean }
  | { type: 'header'; key: string; label: string }
  | { type: 'divider'; key: string };

export interface DropdownMenuProps {
  /** The button's accessible name, for example "Account menu for Erin Walsh". */
  label: string;
  /** What the button shows. */
  toggle: ReactNode;
  entries: DropdownEntry[];
  align?: 'start' | 'end';
  toggleClassName?: string;
  /** Bootstrap's caret after the toggle. Turn it off when the toggle draws its own chevron. */
  caret?: boolean;
}

/**
 * A menu button (WAI-ARIA menu button pattern) styled as a Bootstrap dropdown, without Bootstrap's JavaScript: arrow
 * keys move through the items, Escape or a click outside closes it, and focus returns to the button.
 */
export function DropdownMenu({
  label,
  toggle,
  entries,
  align = 'end',
  toggleClassName = 'btn btn-light',
  caret = true,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    const move = (next: number) => {
      event.preventDefault();
      list[(next + list.length) % list.length]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        move(index + 1);
        break;
      case 'ArrowUp':
        move(index - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(list.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className="dropdown">
      <button
        ref={buttonRef}
        type="button"
        className={caret ? `${toggleClassName} dropdown-toggle` : toggleClassName}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {toggle}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          className={`dropdown-menu show ${align === 'end' ? 'dropdown-menu-end' : ''}`}
          style={{ position: 'absolute', inset: align === 'end' ? '100% 0 auto auto' : '100% auto auto 0' }}
          onKeyDown={onMenuKeyDown}
        >
          {entries.map((entry) => {
            if (entry.type === 'divider') {
              return <div key={entry.key} role="separator" className="dropdown-divider" />;
            }
            if (entry.type === 'header') {
              return (
                <div key={entry.key} role="presentation" className="dropdown-header">
                  {entry.label}
                </div>
              );
            }
            return (
              <button
                key={entry.key}
                type="button"
                role="menuitem"
                className="dropdown-item d-flex align-items-center gap-2 py-2"
                disabled={entry.disabled}
                onClick={() => {
                  close(true);
                  entry.onSelect();
                }}
              >
                {entry.icon && <i className={`bi ${entry.icon}`} aria-hidden="true" />}
                {entry.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
