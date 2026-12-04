import { Outlet } from '@tanstack/react-router';
import styles from './RootLayout.module.css';

/**
 * The frame around every page: a mobile-first column, centred on wider screens, and wide enough
 * for the sidebar layout (ListsLayout) on a desktop.
 * `<Outlet />` renders the matched child route (like Angular's `<router-outlet>`).
 */
export function RootLayout() {
  return (
    <div className={styles.layout}>
      <Outlet />
    </div>
  );
}
