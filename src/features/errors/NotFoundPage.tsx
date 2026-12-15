import { PageHeader, SectionCard } from '@mmf/shared';
import { Link } from 'react-router';
import { paths } from '@/app/paths';

/** An unknown address, or a record outside the caller's scope (never say it exists). */
export function NotFoundPage() {
  return (
    <>
      <PageHeader title="We could not find that page." />
      <SectionCard title="What you can do">
        <p>Check the address, or start again from the overview.</p>
        <Link to={paths.overview} className="btn btn-primary">
          Go to the overview
        </Link>
      </SectionCard>
    </>
  );
}
