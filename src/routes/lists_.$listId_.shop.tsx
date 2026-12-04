import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { NotFound } from '../components/NotFound/NotFound';
import { ShoppingPage } from '../components/ShoppingPage/ShoppingPage';
import { listExists, loadCurrentListId } from '../data/lists';

// A trailing `_` in the file name keeps a segment's layout out: `$listId_` so it doesn't render
// inside ListPage (D-16), and `lists_` so it doesn't get the desktop sidebar (`lists.tsx`, D-22).
// The URL is still `/lists/$listId/shop`.
export const Route = createFileRoute('/lists_/$listId_/shop')({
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
