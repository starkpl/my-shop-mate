import { StatusPage } from '../StatusPage/StatusPage';
import styles from './ErrorPage.module.css';

/**
 * The root route's error screen: shown when a route throws, e.g. because browser storage is full
 * or blocked. Replaces the router's default "Something went wrong!" with a friendlier message.
 */
export function ErrorPage() {
  return (
    <StatusPage
      title="Something went wrong"
      text="MyShopMate couldn't read or save your lists. Your browser's storage may be full or blocked."
      action={
        <button type="button" className={styles.reload} onClick={() => window.location.reload()}>
          Reload
        </button>
      }
    />
  );
}
