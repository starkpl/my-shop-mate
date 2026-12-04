import { getRouteApi } from '@tanstack/react-router';
import { ListView } from '../ListView/ListView';

// Typed access to the `/` route's loader data from outside the route file (avoids importing it).
const homeRoute = getRouteApi('/');

/** Temporary home page (slice 2): today's list, which the route loader has made sure exists. */
export function TodayPage() {
  const { listId } = homeRoute.useLoaderData();
  return <ListView listId={listId} />;
}
