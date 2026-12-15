import { PageHeader, SectionCard } from '@mmf/shared';
import { Link } from 'react-router';
import { paths } from '@/app/paths';

/** `/forbidden`: a page the role cannot use (DHE_CONSOLE_PLAN.md section 7.5). */
export function ForbiddenPage() {
  return (
    <>
      <PageHeader title="You do not have access to this page." />
      <SectionCard title="What you can do">
        <p>Your role does not include this page. If you need it, ask a Program Administrator.</p>
        <Link to={paths.overview} className="btn btn-primary">
          Go to the overview
        </Link>
      </SectionCard>
    </>
  );
}
