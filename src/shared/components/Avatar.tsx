import { initials } from '../format/text';

export interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * A round badge with a person's initials, in the primary color. Decorative: the name is always written next to it or
 * in the control's accessible name, so screen readers skip it.
 */
export function Avatar({ name, size = 'md', className = '' }: AvatarProps) {
  return (
    <span className={`mmf-avatar mmf-avatar-${size} ${className}`.trim()} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
