import type { ErrorComponentProps } from '@tanstack/react-router';
import { useEffect } from 'react';
import { StatusPage } from '../StatusPage/StatusPage';
import styles from './ErrorPage.module.css';

/**
 * The root route's error screen: shown when a route throws, e.g. because browser storage is full
 * or blocked. Replaces the router's default "Something went wrong!" with a friendlier message.
 */
export function ErrorPage({ error }: ErrorComponentProps) {
  // Logging is a side effect outside React, so it belongs in an effect, not in render.
  // The router doesn't log errors in production builds, so this keeps the cause findable.
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      title="Something went wrong"
      text="MyShopMate couldn't load your lists. If it keeps happening, your browser's storage may be full or blocked."
      action={
        <button type="button" className={styles.reload} onClick={() => window.location.reload()}>
          Reload
        </button>
      }
    />
  );
}
