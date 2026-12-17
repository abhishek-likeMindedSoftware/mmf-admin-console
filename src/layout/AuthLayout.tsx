import { Outlet } from 'react-router';
import { APP_NAME } from '@/config/env';
import { BrandLockup } from './BrandLockup';
import { MAIN_CONTENT_ID, SkipLink } from './SkipLink';

const points = [
  {
    icon: 'bi-inbox',
    title: 'One work queue',
    text: 'Unmatched students, locked accounts, file problems and delivery failures, in one place.',
  },
  {
    icon: 'bi-file-earmark-text',
    title: 'From offers to claims',
    text: 'Load offer files, follow every claim and deliver each one to its college.',
  },
  {
    icon: 'bi-bar-chart-line',
    title: 'Reports as it happens',
    text: 'Program figures and a full audit history, for DHE and for each college.',
  },
];

/**
 * The shell for sign-in and password pages, in the console's colors: a brand panel on wide screens and the form on
 * the right. The brand lockup (Commonwealth seal, wordmark and app name) matches the student portal header.
 */
export function AuthLayout() {
  return (
    <div className="mmf-auth">
      <SkipLink />
      <aside className="mmf-auth-aside" aria-label={`About the ${APP_NAME}`}>
        <span className="mmf-brand">
          <BrandLockup size={44} light />
        </span>
        <p className="mmf-auth-headline">Run Direct Admissions for Massachusetts public colleges.</p>
        <ul className="mmf-auth-points">
          {points.map((point) => (
            <li key={point.title}>
              <i className={`bi ${point.icon}`} aria-hidden="true" />
              <div>
                <strong>{point.title}</strong>
                <p>{point.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mmf-auth-footnote">
          For DHE staff and partner colleges. A DHE program administrator creates each account.
        </p>
      </aside>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="mmf-auth-main">
        <div className="mmf-auth-mobile-brand">
          <span className="mmf-brand">
            <BrandLockup />
          </span>
        </div>
        <div className="mmf-auth-card">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
