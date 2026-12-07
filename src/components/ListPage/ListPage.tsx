import { Link, Navigate, getRouteApi } from '@tanstack/react-router';
import { useCurrentListId, useListExists } from '../../data/lists';
import { formatListDate } from '../../lib/dates';
import { ListView } from '../ListView/ListView';
import { NewListButton } from '../NewListButton/NewListButton';
import styles from './ListPage.module.css';

// Typed access to the route's params from outside the route file (avoids importing it).
const listRoute = getRouteApi('/lists/$listId');

/**
 * One list's page (`/lists/$listId`). The route's loader has already checked the list exists.
 * Current and previous lists are both fully editable (R5); only the header differs.
 */
export function ListPage() {
  const { listId } = listRoute.useParams();
  const currentListId = useCurrentListId();
  // Derived during render: when a newer list is created, this page becomes "previous" by itself.
  const isCurrent = listId === currentListId;
  const listExists = useListExists(listId);

  // The list is gone: it moved to today (R17), maybe in another tab, which this tab's own
  // visibility check can't see. Follow it, so nothing gets added to a list that no longer exists.
  // RootLayout navigates to the same place when the move happens in this tab.
  if (!listExists && currentListId !== undefined) {
    return <Navigate to="/lists/$listId" params={{ listId: currentListId }} replace />;
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/lists" className={styles.iconLink} aria-label="All lists">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
            <path d="M12 7v5l3 2" />
          </svg>
        </Link>
        <div className={styles.titles}>
          <span className={isCurrent ? styles.eyebrowCurrent : styles.eyebrow}>
            {isCurrent ? 'Current list' : 'Previous list'}
          </span>
          <h1>{formatListDate(listId)}</h1>
        </div>
        {isCurrent || currentListId === undefined ? (
          <NewListButton variant="outline" />
        ) : (
          <Link to="/lists/$listId" params={{ listId: currentListId }} className={styles.current}>
            Current
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        )}
      </header>

      {/* key: moving to another list (e.g. the "Current" link) reuses this page, so without it the
          add form would keep text typed on the previous list. A new key gives a fresh form. */}
      <ListView key={listId} listId={listId} currentListId={currentListId} />

      {/* Shopping mode exists for the current list only (R12, D-16). A link, not a button,
          because it goes to another URL. */}
      {isCurrent && (
        <div className={styles.shopBar}>
          <Link to="/lists/$listId/shop" params={{ listId }} className={styles.shop}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7h-7A2 2 0 0 1 6.5 18z" />
              <path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            Start shopping
          </Link>
        </div>
      )}
    </main>
  );
}
