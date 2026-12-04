import { createFileRoute } from '@tanstack/react-router';
import { ListsLayout } from '../components/ListsLayout/ListsLayout';

// A layout route: `/lists` and `/lists/$listId` render inside it (its `<Outlet />`). On a wide
// screen it adds the sidebar of lists (R13, D-22); on a phone it adds nothing.
export const Route = createFileRoute('/lists')({
  component: ListsLayout,
});
