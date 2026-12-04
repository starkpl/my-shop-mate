import { Navigate } from '@tanstack/react-router';
import { useCurrentListId } from '../../data/lists';
import { NewListButton } from '../NewListButton/NewListButton';
import { StatusPage } from '../StatusPage/StatusPage';

/** Shown on `/` when there are no lists yet (R3). */
export function EmptyState() {
  // The route's beforeLoad only decides once. If a list appears while this screen is open (e.g.
  // created in another tab), the live query sees it and we move on to it.
  const currentListId = useCurrentListId();
  if (currentListId !== undefined) {
    // <Navigate> navigates when rendered: the declarative form of navigate(), for use in render.
    return <Navigate to="/lists/$listId" params={{ listId: currentListId }} replace />;
  }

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
      // `replace`, like the <Navigate> above: creating the list also makes the live query fire that
      // redirect, and whichever navigation wins, `/` must not stay in the history (Back would land
      // on `/` and bounce straight back to the list).
      action={<NewListButton variant="primary" label="New list for today" replace />}
    />
  );
}
