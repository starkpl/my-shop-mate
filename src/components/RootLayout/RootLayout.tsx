import { useEffect } from 'react';
import { Outlet, useRouter } from '@tanstack/react-router';
import { moveCurrentListToToday } from '../../data/lists';
import { pathAfterListMove } from '../../lib/lists';
import styles from './RootLayout.module.css';

/**
 * The frame around every page: a mobile-first column, centred on wider screens, and wide enough
 * for the sidebar layout (ListsLayout) on a desktop.
 * `<Outlet />` renders the matched child route (like Angular's `<router-outlet>`).
 *
 * It also moves an unstarted current list to today when the app comes back to the front (R17):
 * phones usually resume the installed app from memory rather than start it again.
 */
export function RootLayout() {
  const router = useRouter();

  // A real side effect outside React: a document event listener. The cleanup removes it when the
  // layout unmounts (and between StrictMode's double run in development).
  useEffect(() => {
    async function moveListIfVisible() {
      if (document.visibilityState !== 'visible') return;
      try {
        const moved = await moveCurrentListToToday();
        if (moved === undefined) return;
        // Read the location now, not from a render: it's where the user is when the move is done.
        const path = pathAfterListMove(router.state.location.pathname, moved.from, moved.to);
        if (path !== undefined) await router.navigate({ href: path, replace: true });
      } catch (error) {
        console.error('Could not move the current list to today', error);
      }
    }
    const onVisibilityChange = () => void moveListIfVisible();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [router]);

  return (
    <div className={styles.layout}>
      <Outlet />
    </div>
  );
}
