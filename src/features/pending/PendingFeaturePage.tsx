import { PageHeader, SectionCard } from '@mmf/shared';
import type { Milestone } from '@/app/featureRoutes';
import { paths } from '@/app/paths';

export interface PendingFeaturePageProps {
  title: string;
  milestone: Milestone;
}

/**
 * Stands in for a page whose milestone (DHE_CONSOLE_PLAN.md section 12) has not been built, so navigation, guards and
 * roles can be checked end to end now. Each feature replaces it by adding `lazy` to its entry in featureRoutes.ts.
 */
export function PendingFeaturePage({ title, milestone }: PendingFeaturePageProps) {
  return (
    <>
      <PageHeader title={title} breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: title }]} />
      <div className="row g-4">
        <div className="col-12">
          <SectionCard title="Not built yet">
            <p className="mb-0">
              This page is part of milestone {milestone} in the DHE Console plan. Your access to it is already checked.
            </p>
          </SectionCard>
        </div>
      </div>
    </>
  );
}
