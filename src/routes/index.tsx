import { createFileRoute } from '@tanstack/react-router';
import { TodayPage } from '../components/TodayPage/TodayPage';
import { ensureList } from '../data/lists';
import { todayListId } from '../lib/dates';

export const Route = createFileRoute('/')({
  // Stopgap until slice 3: opening the app creates today's list if needed, then shows it.
  // The loader runs before the page renders (like an Angular resolver).
  loader: async () => {
    const listId = todayListId();
    await ensureList(listId);
    return { listId };
  },
  component: TodayPage,
});
