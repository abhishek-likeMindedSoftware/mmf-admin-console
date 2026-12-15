import { HubPage } from './HubPage';
import { contentRulesHub } from './hubs';

/** `/content-rules`: content, rules and profile templates in one place. */
export function ContentRulesPage() {
  return (
    <HubPage
      title="Content & Rules"
      subtitle="Portal text, emails and letters, program rules and profile questions."
      sections={contentRulesHub}
    />
  );
}
