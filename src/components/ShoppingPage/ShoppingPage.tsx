import { Link, Navigate, getRouteApi } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { toggleItem, useListItems } from '../../data/items';
import { useCurrentListId } from '../../data/lists';
import { formatListDate } from '../../lib/dates';
import { ShoppingItemRow } from '../ShoppingItemRow/ShoppingItemRow';
import styles from './ShoppingPage.module.css';

const shopRoute = getRouteApi('/lists/$listId_/shop');

/**
 * Shopping mode (`/lists/$listId/shop`, R11, R12): the current list, tick only, with larger rows
 * and a progress bar. The route's loader has already checked this is the current list.
 */
export function ShoppingPage() {
  const { listId } = shopRoute.useParams();
  // The same live query and toggle as the normal list view: ticking here shows there too.
  const items = useListItems(listId);
  // The loader checked this is the current list, but a newer list can appear while the page is
  // open (e.g. "New list" in another tab). Derived live, like ListPage's "current" check.
  const currentListId = useCurrentListId();

  // All derived during render from `items`, so they update as soon as an item is ticked.
  const checkedCount = items.filter((item) => item.checked).length;
  const allDone = items.length > 0 && checkedCount === items.length;
  const summary = `${checkedCount} of ${items.length} in the basket`;
  const percent = items.length === 0 ? 0 : Math.round((checkedCount / items.length) * 100);

  // On a list taller than the screen the banner renders below the fold, so bring it into view
  // when the last item is ticked (R11: "the screen says so"). Scrolling is a side effect outside
  // React, so it belongs in an effect; `[allDone]` runs it only when that value changes.
  // `nearest` doesn't move the page if the banner is already visible.
  const bannerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (allDone) bannerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [allDone]);

  if (currentListId !== undefined && currentListId !== listId) {
    return <Navigate to="/lists/$listId" params={{ listId }} replace />;
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.top}>
          <div className={styles.titles}>
            <span className={styles.eyebrow}>Shopping</span>
            <h1>{formatListDate(listId)}</h1>
          </div>
          <Link to="/lists/$listId" params={{ listId }} className={styles.done}>
            Done
          </Link>
        </div>

        {items.length > 0 && (
          <div className={styles.progress}>
            {/* A div with progressbar semantics: the native <progress> is hard to style the same
                way in every browser. aria-valuetext makes screen readers say the words, not "33%". */}
            <div
              className={styles.track}
              role="progressbar"
              aria-label="In the basket"
              aria-valuemin={0}
              aria-valuemax={items.length}
              aria-valuenow={checkedCount}
              aria-valuetext={summary}
            >
              <div className={styles.fill} style={{ width: `${percent}%` }} />
            </div>
            {/* Hidden from screen readers: the progressbar's aria-valuetext already says it. */}
            <span className={styles.summary} aria-hidden="true">
              {summary}
            </span>
          </div>
        )}
      </header>

      {items.length === 0 ? (
        <p className={styles.empty}>Nothing on this list yet. Tap Done and add some items first.</p>
      ) : (
        <ul className={styles.list} aria-label="Items">
          {items.map((item) => (
            <ShoppingItemRow key={item.id} item={item} onToggle={toggleItem} />
          ))}
        </ul>
      )}

      {/* A live region that's always in the page, so screen readers announce the banner when the
          last item is ticked (a region added together with its text is often not announced). */}
      <div role="status">
        {allDone && (
          <div ref={bannerRef} className={styles.banner}>
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
            <div className={styles.bannerText}>
              <span className={styles.bannerTitle}>Everything’s in the basket</span>
              <Link to="/lists/$listId" params={{ listId }} className={styles.bannerLink}>
                Finish shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
