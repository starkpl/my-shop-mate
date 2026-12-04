import { createFileRoute, notFound } from '@tanstack/react-router';
import { ListPage } from '../components/ListPage/ListPage';
import { NotFound } from '../components/NotFound/NotFound';
import { listExists } from '../data/lists';

export const Route = createFileRoute('/lists/$listId')({
  // The loader only checks the list exists; the page reads the data itself with live queries.
  // Throwing `notFound()` renders this route's notFoundComponent instead of the page.
  loader: async ({ params }) => {
    if (!(await listExists(params.listId))) throw notFound();
  },
  component: ListPage,
  notFoundComponent: NotFound,
});
