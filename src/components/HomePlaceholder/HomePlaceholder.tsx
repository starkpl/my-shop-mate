import styles from './HomePlaceholder.module.css';

/** Temporary home screen until slice 3 adds "go to the current list / empty state". */
export function HomePlaceholder() {
  return (
    <main className={styles.home}>
      <h1>MyShopMate</h1>
      <p className={styles.tagline}>Your offline grocery list.</p>
    </main>
  );
}
