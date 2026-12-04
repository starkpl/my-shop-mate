import { NewListButton } from '../NewListButton/NewListButton';
import { StatusPage } from '../StatusPage/StatusPage';

/** Shown on `/` when there are no lists yet (R3). */
export function EmptyState() {
  return (
    <StatusPage
      icon={
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7h-7A2 2 0 0 1 6.5 18z" />
          <path d="M9 7V5a3 3 0 0 1 6 0v2" />
        </svg>
      }
      title="No lists yet"
      text="Start a list for today, add what you need, and tick items off in the shop."
      action={<NewListButton variant="primary" label="New list for today" />}
    />
  );
}
