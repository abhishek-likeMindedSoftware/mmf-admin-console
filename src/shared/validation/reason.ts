import { z } from 'zod';

// The API's ReasonRules: every audited change made by staff carries a reason of 10 to 500 characters.
export const REASON_MIN = 10;
export const REASON_MAX = 500;

const message = `Enter a reason of ${String(REASON_MIN)} to ${String(REASON_MAX)} characters.`;

export const reasonSchema = z.string().trim().min(REASON_MIN, message).max(REASON_MAX, message);
