export type BadgeTone = 'primary' | 'success' | 'secondary' | 'warning' | 'danger' | 'info' | 'light';

// DHE_CONSOLE_PLAN.md section 5.5 (the portal's map from 02-data-model.md, plus the console statuses). Keys are the
// status with spaces removed, lowercase, so "NotLinked" and "Not linked" both match.
const TONES: Record<Exclude<BadgeTone, 'light'>, string[]> = {
  primary: ['available', 'linked', 'linkedbyverification', 'linkedbydhe', 'active'],
  success: [
    'claimed',
    'done',
    'delivered',
    'acknowledged',
    'accepted',
    'received',
    'published',
    'resolved',
    'validated',
    'valid',
    'loaded',
    'succeeded',
    'approved',
  ],
  secondary: ['draft', 'notstarted', 'notlinked', 'superseded', 'retired', 'withdrawn', 'inactive'],
  warning: [
    'duesoon',
    'waiting',
    'additionalsteprequired',
    'uploaded',
    'inreview',
    'inprogress',
    'partial',
    'duplicate',
    'fixed',
  ],
  danger: ['failed', 'overdue', 'locked', 'expired', 'returned', 'error', 'rejected'],
  info: ['updated', 'new', 'queued', 'sent', 'submitted', 'validating', 'requested'],
};

const TONE_BY_STATUS = new Map<string, BadgeTone>(
  Object.entries(TONES).flatMap(([tone, statuses]) => statuses.map((status) => [status, tone as BadgeTone] as const)),
);

export const BADGE_ICONS: Record<BadgeTone, string> = {
  primary: 'bi-circle-fill',
  success: 'bi-check-circle-fill',
  secondary: 'bi-dash-circle',
  warning: 'bi-exclamation-triangle-fill',
  danger: 'bi-x-octagon-fill',
  info: 'bi-info-circle-fill',
  light: 'bi-circle',
};

export function statusTone(status: string): BadgeTone {
  return TONE_BY_STATUS.get(status.replace(/[\s_-]/g, '').toLowerCase()) ?? 'secondary';
}

export type Priority = 'High' | 'Normal' | 'Low';

export const PRIORITY_TONES: Record<Priority, BadgeTone> = { High: 'danger', Normal: 'secondary', Low: 'light' };
