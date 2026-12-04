import { Link } from '@tanstack/react-router';
import { StatusPage } from '../StatusPage/StatusPage';
import styles from './NotFound.module.css';

/** Shown for an unknown list id or any unknown URL. */
export function NotFound() {
  return (
    <StatusPage
      title="List not found"
      text="There's no list at this address."
      action={
        <Link to="/" className={styles.home}>
          Go home
        </Link>
      }
    />
  );
}
