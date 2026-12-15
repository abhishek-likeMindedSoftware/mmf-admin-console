import { useCallback } from 'react';
import { useAppSelector } from '@/app/hooks';
import { type Access, canAccess } from './permissions';
import { selectPermissions } from './sessionSlice';

/** `const canUnlock = useCan()('students.unlock')`: for navigation and page guards. Buttons follow `actions` from the API. */
export function useCan(): (access: Access) => boolean {
  const granted = useAppSelector(selectPermissions);
  return useCallback((access: Access) => canAccess(granted, access), [granted]);
}
