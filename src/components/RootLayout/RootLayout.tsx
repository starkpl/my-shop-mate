import { Outlet } from '@tanstack/react-router';
import styles from './RootLayout.module.css';

/**
 * The frame around every page: a mobile-first column, centred on wider screens.
 * `<Outlet />` renders the matched child route (like Angular's `<router-outlet>`).
 */
export function RootLayout() {
  return (
    <div className={styles.layout}>
      <Outlet />
    </div>
  );
}
