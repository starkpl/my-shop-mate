import { createFileRoute } from '@tanstack/react-router';
import { CurrentListPage } from '../components/CurrentListPage/CurrentListPage';
import { openCurrentList } from '../data/lists';
import { todayListId } from '../lib/dates';

export const Route = createFileRoute('/')({
  // Stopgap until slice 3: the app opens on the current (newest) list. With no lists at all it
  // creates today's, because there's no empty state or "New list" yet.
  // The loader runs before the page renders (like an Angular resolver).
  loader: async () => ({ listId: await openCurrentList(todayListId()) }),
  component: CurrentListPage,
});
