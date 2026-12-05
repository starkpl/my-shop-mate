import { Link } from '@tanstack/react-router';
import { useListSummaries } from '../../data/lists';
import { AppearanceSwitch } from '../AppearanceSwitch/AppearanceSwitch';
import { DataSection } from '../DataSection/DataSection';
import { ListLinks } from '../ListLinks/ListLinks';
import { NewListButton } from '../NewListButton/NewListButton';
import styles from './HistoryPage.module.css';

/**
 * "All lists" (`/lists`, R4): every list newest first, each opening its own page, and the
 * Appearance switch (N5) and the Data section (R16) at the bottom. On a wide screen the sidebar already shows all that
 * (R13), so this page shows a short "Pick a list" message instead; CSS picks which.
 */
export function HistoryPage() {
  const summaries = useListSummaries();

  return (
    <main className={styles.page}>
      <div className={styles.phone}>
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

        <ListLinks summaries={summaries} variant="cards" />

        {/* Pushed to the bottom of the screen by its margin (HistoryPage.module.css). */}
        <div className={styles.settings}>
          <AppearanceSwitch />
          <DataSection />
        </div>
      </div>

      <div className={styles.wide}>
        {summaries.length === 0 ? (
          <>
            <h1>No lists yet</h1>
            <p className={styles.hint}>Start one with “New list” in the sidebar.</p>
          </>
        ) : (
          <>
            <h1>Pick a list</h1>
            <p className={styles.hint}>Choose a list in the sidebar to see its items.</p>
          </>
        )}
      </div>
    </main>
  );
}
