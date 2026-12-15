import { useId, useState } from 'react';
import { DropdownMenu, type DropdownEntry, EditOffcanvas } from '@mmf/shared';
import type { GridState } from './gridQuery';
import { viewSignature } from './savedViews';
import type { GridView } from './types';

const NAME_MAX = 60;

interface SavedViewsMenuProps {
  state: GridState;
  systemViews: GridView[];
  myViews: GridView[];
  onApply: (view: GridView) => void;
  onSave: (name: string) => void;
  onDelete: (key: string) => void;
  /** The state a view's missing parts fall back to. */
  base: GridState;
}

/** System views from the page and the user's own saved views: pick one, save the current one, or delete one. */
export function SavedViewsMenu({ state, systemViews, myViews, onApply, onSave, onDelete, base }: SavedViewsMenuProps) {
  const nameId = useId();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const current = viewSignature(state);
  const active = [...systemViews, ...myViews].find((view) => viewSignature({ ...base, ...view.state }) === current);
  const activeMine = active && myViews.includes(active) ? active : undefined;
  const trimmed = name.trim();

  const item = (view: GridView, mine: boolean): DropdownEntry => ({
    type: 'item',
    key: `${mine ? 'my' : 'system'}-${view.key}`,
    label: view === active ? `${view.label} (showing)` : view.label,
    icon: mine ? 'bi-person' : 'bi-eye',
    onSelect: () => onApply(view),
  });

  const entries: DropdownEntry[] = [
    ...(systemViews.length ? [{ type: 'header', key: 'h-system', label: 'Views' } as const] : []),
    ...systemViews.map((view) => item(view, false)),
    ...(myViews.length ? [{ type: 'header', key: 'h-my', label: 'My views' } as const] : []),
    ...myViews.map((view) => item(view, true)),
    { type: 'divider', key: 'd1' },
    {
      type: 'item',
      key: 'save',
      label: 'Save current view',
      icon: 'bi-bookmark-plus',
      onSelect: () => setSaving(true),
    },
    ...(activeMine
      ? [
          {
            type: 'item',
            key: 'delete',
            label: `Delete "${activeMine.label}"`,
            icon: 'bi-trash',
            onSelect: () => onDelete(activeMine.key),
          } as const,
        ]
      : []),
  ];

  const close = () => {
    setSaving(false);
    setName('');
  };

  return (
    <>
      <DropdownMenu
        label="Views"
        toggleClassName="btn btn-light btn-sm"
        align="start"
        toggle={
          <>
            <i className="bi bi-bookmark me-1" aria-hidden="true" />
            {active?.label ?? 'Custom view'}
          </>
        }
        entries={entries}
      />
      <EditOffcanvas
        open={saving}
        title="Save current view"
        onClose={close}
        width={420}
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={close}>
              Cancel
            </button>
            <button type="submit" form={`${nameId}-form`} className="btn btn-primary" disabled={!trimmed}>
              Save view
            </button>
          </>
        }
      >
        <form
          id={`${nameId}-form`}
          onSubmit={(event) => {
            event.preventDefault();
            if (!trimmed) return;
            onSave(trimmed);
            close();
          }}
        >
          <p className="text-secondary">
            Saves the filters, search, sort and grouping you have now. Saved views stay on this browser.
          </p>
          <label htmlFor={nameId} className="form-label">
            View name
          </label>
          <input
            id={nameId}
            className="form-control"
            maxLength={NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </form>
      </EditOffcanvas>
    </>
  );
}
