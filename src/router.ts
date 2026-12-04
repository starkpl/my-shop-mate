import { createHashHistory, createRouter, type RouterHistory } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

/**
 * Creates the app router. Hash history (`/#/lists/…`) lets deep links and reloads work on
 * GitHub Pages without server rewrites (D-09). Tests pass a memory history instead.
 */
export function createAppRouter(history: RouterHistory = createHashHistory()) {
  return createRouter({ routeTree, history });
}

// Registers the router type globally, so <Link to>, useParams etc. are fully type-safe.
declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
