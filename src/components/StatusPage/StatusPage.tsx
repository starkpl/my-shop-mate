import type { ReactNode } from 'react';
import styles from './StatusPage.module.css';

type StatusPageProps = {
  title: string;
  text: string;
  /** Optional picture above the title, e.g. the empty-state basket. */
  icon?: ReactNode;
  /** The way forward: a button or a link. */
  action: ReactNode;
};

/** A centred full-screen message: the empty state, not-found and error screens share it. */
export function StatusPage({ title, text, icon, action }: StatusPageProps) {
  return (
    <main className={styles.page}>
      {icon && <div className={styles.icon}>{icon}</div>}
      <div className={styles.message}>
        <h1>{title}</h1>
        <p className={styles.text}>{text}</p>
      </div>
      {action}
    </main>
  );
}
