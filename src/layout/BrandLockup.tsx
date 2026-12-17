import { APP_NAME, PRODUCT_NAME } from '@/config/env';
import seal from '@/assets/mass-seal.png';

const FUTURE_SUFFIX = 'Future';

export interface BrandLockupProps {
  /** Seal height and width in pixels. */
  size?: number;
  /** White text for dark backgrounds, such as the sign-in aside. */
  light?: boolean;
}

/**
 * The Commonwealth seal, the "MyMassFuture" wordmark ("Future" in green) and the app name beneath it, the same lockup
 * the student portal shows in its header. The seal is decorative, so it has empty alt text.
 */
export function BrandLockup({ size = 36, light = false }: BrandLockupProps) {
  const hasSuffix = PRODUCT_NAME.endsWith(FUTURE_SUFFIX);
  const lead = hasSuffix ? PRODUCT_NAME.slice(0, -FUTURE_SUFFIX.length) : PRODUCT_NAME;

  return (
    <span className={`mmf-lockup${light ? ' is-light' : ''}`}>
      <img src={seal} alt="" width={size} height={size} className="mmf-seal" style={{ width: size, height: size }} />
      <span className="mmf-lockup-text">
        <strong>
          {lead}
          {hasSuffix && <span className="mmf-lockup-future">{FUTURE_SUFFIX}</span>}
        </strong>
        <span>{APP_NAME}</span>
      </span>
    </span>
  );
}
