import { RouterProvider, createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { createAppRouter } from '../router';

type RenderRouteOptions = {
  /**
   * Render into a `<div id="root">`, the full-height column index.html mounts the app in
   * (global.css). Browser tests that check the page's height need it. Default: a plain `<div>`.
   */
  inAppRoot?: boolean;
};

/** Renders the real app router at `path`, using in-memory history instead of the URL hash. */
export function renderRoute(path: string, { inAppRoot = false }: RenderRouteOptions = {}) {
  let container: HTMLElement | undefined;
  if (inAppRoot) {
    container = document.createElement('div');
    container.id = 'root';
    // Testing Library removes it again after the test, as it does its own containers.
    document.body.append(container);
  }
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  return { router, ...render(<RouterProvider router={router} />, { container }) };
}
