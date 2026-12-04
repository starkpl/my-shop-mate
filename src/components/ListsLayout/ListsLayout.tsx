import { Outlet } from '@tanstack/react-router';
import { Sidebar } from '../Sidebar/Sidebar';
import styles from './ListsLayout.module.css';

/**
 * The layout around `/lists` and `/lists/$listId` (R13, D-22). On a wide screen: the sidebar of
 * lists, then the page in the main pane. On a phone the sidebar is hidden and the page shows as
 * before. Only CSS decides which (a media query), so there's no viewport state in JS and no
 * layout jump on start.
 */
export function ListsLayout() {
  return (
    <div className={styles.layout}>
      {/* First in the DOM, so Tab reaches the sidebar before the main pane. */}
      <div className={styles.sidebar}>
        <Sidebar />
      </div>
      <div className={styles.pane}>
        <Outlet />
      </div>
    </div>
  );
}
