import type { SkippedItem } from '@/api/invitationsApi';

/** What was left out of an import or a send, and why. */
export function SkippedList({ items }: { items: SkippedItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="small mb-0 mt-2">
      {items.map((item, index) => (
        <li key={`${item.name}-${String(index)}`}>
          <strong>{item.name}:</strong> {item.reason}
        </li>
      ))}
    </ul>
  );
}
