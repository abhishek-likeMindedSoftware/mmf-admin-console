import { type ReactNode } from 'react';
import { useDocumentTitle } from '@mmf/shared';

export interface AuthHeadingProps {
  title: string;
  lead?: ReactNode;
}

/** The page's h1 and a short line under it, for the sign-in and password pages. Also sets the browser tab title. */
export function AuthHeading({ title, lead }: AuthHeadingProps) {
  useDocumentTitle(title);
  return (
    <>
      <h1 className="mmf-auth-title">{title}</h1>
      {lead ? <p className="mmf-auth-lead">{lead}</p> : <div className="mb-4" />}
    </>
  );
}
