import { type ReactNode } from 'react';
import { Link } from 'react-router';
import { formatNumber } from '../format/text';

export interface StatCardProps {
  label: string;
  value: number | string;
  supporting?: ReactNode;
  /** Makes the whole card a link, for example to the filtered list behind the figure. */
  to?: string;
}

/** A single figure with its label. Numbers use tabular figures so columns of cards line up. */
export function StatCard({ label, value, supporting, to }: StatCardProps) {
  const content = (
    <div className="card-body">
      <p className="text-secondary small mb-1">{label}</p>
      <p className="h3 mb-0 tabular-nums">{typeof value === 'number' ? formatNumber(value) : value}</p>
      {supporting && <p className="small text-secondary mb-0 mt-1">{supporting}</p>}
    </div>
  );

  return to ? (
    <Link to={to} className="card shadow-sm h-100 text-reset text-decoration-none">
      {content}
    </Link>
  ) : (
    <div className="card shadow-sm h-100">{content}</div>
  );
}
