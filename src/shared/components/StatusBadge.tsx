import { humanize } from '../format/text';
import { BADGE_ICONS, type BadgeTone, type Priority, PRIORITY_TONES, statusTone } from './statusTones';

export interface StatusBadgeProps {
  /** The status as the API sends it ("NotLinked") or as text ("Not linked"). */
  status: string;
  /** Overrides the text; defaults to the status in sentence case. */
  label?: string;
}

/** A status as an icon plus text, never color alone. */
export function StatusBadge({ status, label }: StatusBadgeProps) {
  return <ToneBadge tone={statusTone(status)} label={label ?? humanize(status)} />;
}

export function ToneBadge({ tone, label }: { tone: BadgeTone; label: string }) {
  return (
    <span className={`badge mmf-badge text-bg-${tone}`}>
      <i className={`bi ${BADGE_ICONS[tone]}`} aria-hidden="true" />
      {label}
    </span>
  );
}

/** Work item priority: High (danger), Normal (secondary), Low (light with dark text). */
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <ToneBadge tone={PRIORITY_TONES[priority]} label={`${priority} priority`} />;
}
