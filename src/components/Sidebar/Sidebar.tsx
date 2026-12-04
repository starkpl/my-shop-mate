import { useListSummaries } from '../../data/lists';
import { AppearanceSwitch } from '../AppearanceSwitch/AppearanceSwitch';
import { ListLinks } from '../ListLinks/ListLinks';
import { NewListButton } from '../NewListButton/NewListButton';
import styles from './Sidebar.module.css';

/**
 * The desktop sidebar (R13): "New list", every list (the open one highlighted), and the
 * Appearance switch at the bottom. ListsLayout shows it on wide screens only.
 */
export function Sidebar() {
  const summaries = useListSummaries();

  return (
    <div className={styles.sidebar}>
      <div className={styles.header}>
        <h2 className={styles.title}>Lists</h2>
        <NewListButton variant="outline" />
      </div>
      {/* Scrolls on its own when there are many lists; the header and the switch stay put. */}
      <div className={styles.lists}>
        <ListLinks summaries={summaries} variant="compact" />
      </div>
      <div className={styles.appearance}>
        <AppearanceSwitch />
      </div>
    </div>
  );
}
