import { createFileRoute, notFound, rootRouteId } from '@tanstack/react-router';
import { ListPage } from '../components/ListPage/ListPage';
import { listExists } from '../data/lists';

export const Route = createFileRoute('/lists/$listId')({
  // The loader only checks the list exists; the page reads the data itself with live queries.
  // `routeId: rootRouteId` hands the not-found to the root route, so its NotFound screen replaces
  // the whole lists layout, desktop sidebar included, instead of rendering next to it.
  loader: async ({ params }) => {
    if (!(await listExists(params.listId))) throw notFound({ routeId: rootRouteId });
  },
  component: ListPage,
});
