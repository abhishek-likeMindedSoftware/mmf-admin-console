import type { ReactNode } from 'react';
import type { GridState } from './gridQuery';

/** How a column filters: the filter row input, and whether the funnel menu offers its values. */
export type GridFilterKind = 'text' | 'number' | 'date' | 'values';

export interface GridColumn<T> {
  /** The API field this column sorts, filters and groups by. */
  field: string;
  header: string;
  /** The cell; defaults to `value`. */
  render?: (row: T) => ReactNode;
  /** The raw value: the default cell, and the group a row belongs to. */
  value?: (row: T) => string | number | null;
  /** The text for a stored value in filter summaries and group rows (enums: sentence case). */
  valueLabel?: (value: string) => string;
  sortable?: boolean;
  /** Leave out for no filter. */
  filter?: GridFilterKind;
  groupable?: boolean;
  /** The API fields this column puts in an export (default: `field`). */
  exportFields?: string[];
  align?: 'start' | 'end';
  width?: number;
}

/** A named grid state: the system views a page passes in, and the user's saved views. */
export interface GridView {
  key: string;
  label: string;
  state: Partial<GridState>;
}

export interface GridToolbarContext<T> {
  selected: T[];
  clearSelection: () => void;
  refresh: () => void;
}
