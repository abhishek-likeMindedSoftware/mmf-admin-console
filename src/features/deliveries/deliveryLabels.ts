import type { ChannelType, DeliveryRowDto } from '@mmf/shared';

/** Channel types (`ChannelType`) in plain words, in the order the channel form offers them. */
export const CHANNEL_LABELS: Record<string, string> = {
  Portal: 'Institution portal',
  RestApi: 'REST API',
  Sftp: 'Secure file transfer',
  Crm: 'CRM',
} satisfies Record<ChannelType, string>;

export const HOUSING_LABELS: Record<string, string> = { OnCampus: 'On campus', Commute: 'Commuting', Undecided: 'Not sure yet' };

/** The grid's `action` values are the enum names; the row carries the payload's `claim` or `withdraw`. */
export const ACTION_LABELS: Record<string, string> = { Claim: 'Claim', Withdraw: 'Withdrawal', claim: 'Claim', withdraw: 'Withdrawal' };

export const channelLabel = (value: string) => CHANNEL_LABELS[value] ?? value;

export const actionLabel = (row: Pick<DeliveryRowDto, 'action'>) => ACTION_LABELS[row.action] ?? row.action;
