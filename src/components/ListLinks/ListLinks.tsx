import { Link } from '@tanstack/react-router';
import type { ListSummary } from '../../data/types';
import { formatListDate } from '../../lib/dates';
import { formatListMeta } from '../../lib/lists';
import styles from './ListLinks.module.css';

type ListLinksProps = {
  /** Every list, newest first (`useListSummaries()`). */
  summaries: ListSummary[];
  /** `cards`: big cards on the phone's All lists screen. `compact`: rows in the desktop sidebar. */
  variant: 'cards' | 'compact';
};

/**
 * Every list as a link to its page, newest first, with its item counts; the current (newest) list
 * is marked (R4, R13). Shared by the All lists screen and the desktop sidebar.
 */
export function ListLinks({ summaries, variant }: ListLinksProps) {
  if (summaries.length === 0) {
    return <p className={styles.empty}>No lists yet.</p>;
  }

  // Newest first, so the first one is the current list (D-05).
  const currentListId = summaries[0]?.id;

  return (
    <nav aria-label="Shopping lists">
      <ul className={styles[variant]}>
        {summaries.map((summary) => {
          const isCurrent = summary.id === currentListId;
          return (
            <li key={summary.id}>
              {/* <Link> adds aria-current="page" by itself while it's active: its URL is the
                  open page or a parent of it (TanStack matches by prefix by default). So the
                  sidebar marks the selected list with no extra prop or state; the CSS styles
                  that attribute. */}
              <Link
                to="/lists/$listId"
                params={{ listId: summary.id }}
                className={isCurrent ? styles.currentLink : styles.link}
              >
                <span className={styles.text}>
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
  );
}
