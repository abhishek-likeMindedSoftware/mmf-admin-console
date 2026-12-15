import { HubPage } from './HubPage';
import { referenceDataHub } from './hubs';

/** `/reference`: the seven reference sets. */
export function ReferenceDataPage() {
  return (
    <HubPage
      title="Reference Data"
      subtitle="Colleges, programs, terms and the other lists the program uses."
      sections={referenceDataHub}
    />
  );
}
