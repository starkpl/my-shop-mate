import { createFileRoute, redirect } from '@tanstack/react-router';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { loadCurrentListId } from '../data/lists';

export const Route = createFileRoute('/')({
  // The app opens on the current (newest) list (R3). beforeLoad runs before the route renders,
  // like an Angular guard; throwing `redirect` sends the user elsewhere. `replace` swaps the `/`
  // history entry for the list, so the back button doesn't bounce off `/` again.
  beforeLoad: async () => {
    const listId = await loadCurrentListId();
    if (listId !== undefined) {
      throw redirect({ to: '/lists/$listId', params: { listId }, replace: true });
    }
  },
  // Only reached when there are no lists.
  component: EmptyState,
});
