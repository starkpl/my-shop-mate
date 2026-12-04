import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { NotFound } from '../components/NotFound/NotFound';
import { ShoppingPage } from '../components/ShoppingPage/ShoppingPage';
import { listExists, loadCurrentListId } from '../data/lists';

// The trailing `_` in `$listId_` in the file name keeps this route out of the list route's layout:
// the URL is `/lists/$listId/shop`, but it renders on its own, not inside ListPage (D-16).
export const Route = createFileRoute('/lists/$listId_/shop')({
  loader: async ({ params }) => {
    if (!(await listExists(params.listId))) throw notFound();
    // Shopping mode is for the current list only (R11). `replace`, so the back button doesn't
    // land on the `/shop` URL again and bounce straight back.
    if (params.listId !== (await loadCurrentListId())) {
      throw redirect({ to: '/lists/$listId', params: { listId: params.listId }, replace: true });
    }
  },
  component: ShoppingPage,
  notFoundComponent: NotFound,
});
