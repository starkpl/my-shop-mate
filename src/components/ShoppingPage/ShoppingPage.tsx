import { Link, Navigate, getRouteApi } from '@tanstack/react-router';
import {
  ViewTransition,
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { toggleItem, useListItems } from '../../data/items';
import { useCurrentListId, useListExists } from '../../data/lists';
import type { Item } from '../../data/types';
import { formatListDate } from '../../lib/dates';
import { orderForShopping } from '../../lib/items';
import { ShoppingItemRow } from '../ShoppingItemRow/ShoppingItemRow';
import styles from './ShoppingPage.module.css';

const shopRoute = getRouteApi('/lists_/$listId_/shop');

/**
 * How long a freshly ticked item stays in place before it moves to the bottom group (R11, D-24).
 * Long enough to notice a mis-tap; every new tick restarts it. The slide itself (250 ms) is in
 * ShoppingPage.module.css.
 */
const MOVE_DELAY_MS = 1000;

/** A copy of `ids` without `id` (state is never mutated in place). */
function without(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  next.delete(id);
  return next;
}

/**
 * Shopping mode (`/lists/$listId/shop`, R11, R12): the current list, tick only, with rows the size
 * of the normal view's and a progress bar. Ticked items slide below an "In the basket" label after
 * a short delay. The route's loader has already checked this is the current list.
 */
export function ShoppingPage() {
  const { listId } = shopRoute.useParams();
  // The same live query and toggle as the normal list view: ticking here shows there too.
  const items = useListItems(listId);
  // The loader checked this is the current list, but a newer list can appear while the page is
  // open (e.g. "New list" in another tab). Derived live, like ListPage's "current" check.
  const currentListId = useCurrentListId();
  const listExists = useListExists(listId);

  // UI-only state for the delayed move (R11, D-24); the stored items never change order.
  // Ticked here but not moved yet: they stay in place, struck through.
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  // Unticked from the bottom group: held there for one render, then moved back (see handleToggle).
  const [returningIds, setReturningIds] = useState<ReadonlySet<string>>(new Set());
  // Counts ticks, so the timer restarts on each tick but not on an untick within the delay
  // (R11: "1 s after the last tick").
  const [tickCount, setTickCount] = useState(0);

  // One shared timer: each tick clears the old timer in the cleanup and starts a new one, so quick
  // ticks all move together. The cleanup also runs when the page unmounts (Done during the delay),
  // so no update fires on a page that's gone.
  useEffect(() => {
    if (tickCount === 0) return;
    const timer = setTimeout(() => {
      // In a transition, so the <ViewTransition> rows below slide to their new places. Returning
      // the same set when nothing is pending (all unticked again) skips the re-render.
      startTransition(() => setPendingIds((ids) => (ids.size === 0 ? ids : new Set())));
    }, MOVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [tickCount]);

  function handleToggle(item: Item) {
    if (!item.checked) {
      // Ticking: stays in place until the timer moves it.
      setPendingIds((ids) => new Set(ids).add(item.id));
      setTickCount((count) => count + 1);
    } else if (pendingIds.has(item.id)) {
      // Unticking within the delay: it never moved, so it just stops being pending.
      setPendingIds((ids) => without(ids, item.id));
    } else {
      // Unticking from the bottom group: it moves back at once, animated. The item comes from a
      // live query (useSyncExternalStore), and React always applies store updates synchronously,
      // even inside startTransition, so the move itself wouldn't animate. Instead, hold the item in
      // the bottom group in the same synchronous render as the toggle, then release it in a
      // transition: that state change is what moves the row, so React animates it.
      setReturningIds((ids) => new Set(ids).add(item.id));
      startTransition(() => setReturningIds((ids) => without(ids, item.id)));
    }
    toggleItem(item.id);
  }

  // All derived during render from `items`, so they update as soon as an item is ticked.
  const checkedCount = items.filter((item) => item.checked).length;
  const allDone = items.length > 0 && checkedCount === items.length;
  const summary = `${checkedCount} of ${items.length} in the basket`;
  const percent = items.length === 0 ? 0 : Math.round((checkedCount / items.length) * 100);
  const { toGet, inBasket } = orderForShopping(items, { top: pendingIds, bottom: returningIds });

  // One <ViewTransition> per row, named after the item (a CSS identifier can't start with a
  // digit, so the UUID gets a prefix). React gives the row that view-transition-name only while a
  // transition runs, and the browser slides it from its old place to its new one.
  const row = (item: Item) => (
    <ViewTransition key={item.id} name={`item-${item.id}`} default={styles.reorder}>
      <ShoppingItemRow item={item} onToggle={() => handleToggle(item)} />
    </ViewTransition>
  );
  // One flat array of keyed children in one <ul>: a row moving between the groups keeps its DOM
  // node (and so keyboard focus). Two .map() calls side by side, or two lists, would remount it.
  const rows = [
    ...toGet.map(row),
    ...(inBasket.length > 0
      ? [
          <ViewTransition key="in-basket" name="in-basket" default={styles.reorder}>
            {/* A list item holding a heading: screen readers can jump to it, and the list
                keeps only <li> children. */}
            <li className={styles.divider}>
              <h2 className={styles.dividerLabel}>In the basket · {inBasket.length}</h2>
            </li>
          </ViewTransition>,
        ]
      : []),
    ...inBasket.map(row),
  ];

  // On a list taller than the screen the banner renders below the fold, so bring it into view
  // when the last item is ticked (R11: "the screen says so"). Scrolling is a side effect outside
  // React, so it belongs in an effect, which runs only when its dependencies change: when
  // everything becomes ticked, and again when the delayed move lands (`inBasket.length`), because
  // the "In the basket" label can appear then and push the banner back below the fold.
  // `nearest` doesn't move the page if the banner is already visible.
  // A layout effect, not a plain one: it runs inside React's commit, so when that commit is the
  // animated move, the scroll happens before the browser captures the new state. A plain effect
  // would scroll mid-slide, and the page would jump when the slide ends (in browsers without
  // scroll anchoring, such as Safari).
  const bannerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (allDone) bannerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [allDone, inBasket.length]);

  if (currentListId !== undefined && currentListId !== listId) {
    // The list itself is gone: it moved to today (R17), so shopping goes on there. RootLayout
    // navigates there too when the move happens in this tab; both go to the same place.
    if (!listExists) {
      return <Navigate to="/lists/$listId/shop" params={{ listId: currentListId }} replace />;
    }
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
          {rows}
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
