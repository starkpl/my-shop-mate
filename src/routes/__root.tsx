import { createRootRoute } from '@tanstack/react-router';
import { ErrorPage } from '../components/ErrorPage/ErrorPage';
import { NotFound } from '../components/NotFound/NotFound';
import { RootLayout } from '../components/RootLayout/RootLayout';

export const Route = createRootRoute({
  component: RootLayout,
  // Any URL that matches no route.
  notFoundComponent: NotFound,
  // A route that throws, e.g. when localStorage is full or blocked.
  errorComponent: ErrorPage,
});
