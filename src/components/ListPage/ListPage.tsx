import { Link, getRouteApi } from '@tanstack/react-router';
import { useCurrentListId } from '../../data/lists';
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
    </main>
  );
}
