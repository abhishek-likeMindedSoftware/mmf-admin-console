import { useErrorMessage, useToast } from '@mmf/shared';
import { useState } from 'react';
import { useSeedMissingContentMutation } from '@/api/contentApi';
import { useCan } from '@/auth/useCan';
import { ConfirmOffcanvas } from '@/components/ConfirmOffcanvas';
import { HubPage } from './HubPage';
import { contentRulesHub } from './hubs';

/** `/content-rules`: content, rules and profile templates in one place. Super Administrators can also seed missing content. */
export function ContentRulesPage() {
  const canSeed = useCan()('system.seed');
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <HubPage
        title="Content & Rules"
        subtitle="Portal text, emails and letters, program rules and profile questions."
        sections={contentRulesHub}
        actions={
          canSeed ? (
            <button type="button" className="btn btn-outline-primary" onClick={() => setConfirming(true)}>
              <i className="bi bi-database-add me-1" aria-hidden="true" />
              Seed missing content
            </button>
          ) : undefined
        }
      />
      {confirming && <SeedMissingContentOffcanvas onClose={() => setConfirming(false)} />}
    </>
  );
}

/** Confirms Seed missing content, runs it, then reports what was added in a toast. */
function SeedMissingContentOffcanvas({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const messageFor = useErrorMessage();
  const [seed, seeding] = useSeedMissingContentMutation();

  const onConfirm = async () => {
    const response = await seed();
    if (!response.data) return;
    onClose();
    if (response.data.added === 0) {
      toast.info('Nothing was missing, so nothing was added.');
    } else {
      toast.success(response.data.changes.join(' '), { title: 'Missing content added' });
    }
  };

  return (
    <ConfirmOffcanvas
      title="Seed missing content"
      confirmLabel="Seed missing content"
      busy={seeding.isLoading}
      error={seeding.error ? messageFor(seeding.error) : undefined}
      onConfirm={() => void onConfirm()}
      onClose={onClose}
    >
      <p>
        Adds the content blocks, acknowledgments, consents, email templates, field policies, identity questions and task
        templates that come with MyMassFuture and are missing from this database.
      </p>
      <p className="mb-0">
        Nothing already here is changed, and deleted items are not brought back. No students, accounts or offers are added.
        The run is recorded in the audit log.
      </p>
    </ConfirmOffcanvas>
  );
}
