import { RouterProvider, createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { createAppRouter } from '../router';

/**
 * Renders the real app router at `path`, using in-memory history instead of the URL hash.
 * It renders into a `<div id="root">`, as index.html mounts the app, so browser tests see the same
 * full-height column as the app (global.css, D-31).
 */
export function renderRoute(path: string) {
  const container = document.createElement('div');
  container.id = 'root';
  // Testing Library removes it again after the test, as it does with its own containers.
  document.body.append(container);
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  return { router, ...render(<RouterProvider router={router} />, { container }) };
}
