import { getRouteApi } from '@tanstack/react-router';
import { ListView } from '../ListView/ListView';

// Typed access to the `/` route's loader data from outside the route file (avoids importing it).
const homeRoute = getRouteApi('/');

/** Temporary home page (slice 2): the current (newest) list, which the route loader picked. */
export function CurrentListPage() {
  const { listId } = homeRoute.useLoaderData();
  return <ListView listId={listId} />;
}
