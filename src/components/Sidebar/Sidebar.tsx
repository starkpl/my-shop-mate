import { useId } from 'react';
import { useListSummaries } from '../../data/lists';
import { AppearanceSwitch } from '../AppearanceSwitch/AppearanceSwitch';
import { DataSection } from '../DataSection/DataSection';
import { ListLinks } from '../ListLinks/ListLinks';
import { NewListButton } from '../NewListButton/NewListButton';
import styles from './Sidebar.module.css';

/**
 * The desktop sidebar (R13): "New list", every list (the open one highlighted), and the
 * Appearance switch and the Data section (R16) at the bottom. ListsLayout shows it on wide screens only.
 */
export function Sidebar() {
  const summaries = useListSummaries();
  const titleId = useId();

  // <aside> is a landmark ("complementary"), so screen-reader users can jump to the sidebar.
  return (
    <aside className={styles.sidebar} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Lists
        </h2>
        <NewListButton variant="outline" />
      </div>
      {/* Scrolls on its own when there are many lists; the header and the switch stay put. */}
      <div className={styles.lists}>
        <ListLinks summaries={summaries} variant="compact" />
      </div>
      <div className={styles.settings}>
        <AppearanceSwitch />
        <DataSection />
      </div>
    </aside>
  );
}
