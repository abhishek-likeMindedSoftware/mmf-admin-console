import { delay } from 'msw';
import { env } from '@/config/env';

/** Mock control panel switches (section 9.5), kept in sessionStorage so they survive a reload. */
export interface DevControls {
  slowNetwork: boolean;
  failNextRequest: boolean;
}

const KEY = 'mmf-console-mock-controls';
const SLOW_MS = 2000;

export function readControls(): DevControls {
  try {
    return {
      slowNetwork: false,
      failNextRequest: false,
      ...(JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Partial<DevControls>),
    };
  } catch {
    return { slowNetwork: false, failNextRequest: false };
  }
}

export function writeControls(controls: DevControls): void {
  sessionStorage.setItem(KEY, JSON.stringify(controls));
}

/** Waits the configured latency; returns true once when "next request fails" is on (and turns it off). */
export async function applyDevControls(): Promise<boolean> {
  const controls = readControls();
  await delay(controls.slowNetwork ? SLOW_MS : env.mockLatencyMs);
  if (!controls.failNextRequest) return false;
  writeControls({ ...controls, failNextRequest: false });
  return true;
}
