import { Link } from '@tanstack/react-router';
import { useListSummaries } from '../../data/lists';
import { formatListDate } from '../../lib/dates';
import { formatListMeta } from '../../lib/lists';
import { AppearanceSwitch } from '../AppearanceSwitch/AppearanceSwitch';
import { NewListButton } from '../NewListButton/NewListButton';
import styles from './HistoryPage.module.css';

/**
 * "All lists" (`/lists`, R4): every list newest first, each opening its own page, and the
 * Appearance switch (N5) at the bottom.
 */
export function HistoryPage() {
  const summaries = useListSummaries();
  // Newest first, so the first one is the current list (D-05).
  const currentListId = summaries[0]?.id;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        {/* `/` redirects to the current list (or shows the empty state when there are none). */}
        <Link to="/" className={styles.iconLink} aria-label="Back to current list">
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
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </Link>
        <h1 className={styles.title}>All lists</h1>
        <NewListButton variant="outline" />
      </header>

      {summaries.length === 0 ? (
        <p className={styles.empty}>No lists yet.</p>
      ) : (
        <nav aria-label="Shopping lists">
          <ul className={styles.lists}>
            {summaries.map((summary) => {
              const isCurrent = summary.id === currentListId;
              return (
                <li key={summary.id}>
                  <Link
                    to="/lists/$listId"
                    params={{ listId: summary.id }}
                    className={isCurrent ? styles.currentCard : styles.card}
                  >
                    <span className={styles.cardText}>
                      <span className={styles.dateRow}>
                        <span className={styles.date}>{formatListDate(summary.id)}</span>
                        {isCurrent && <span className={styles.badge}>Current</span>}
                      </span>
                      <span className={styles.meta}>
                        {formatListMeta(summary.itemCount, summary.checkedCount)}
                      </span>
                    </span>
                    <svg
                      className={styles.chevron}
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Pushed to the bottom of the screen by its margin (HistoryPage.module.css). */}
      <div className={styles.appearance}>
        <AppearanceSwitch />
      </div>
    </main>
  );
}
