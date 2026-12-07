import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import { prepareListsForStart } from './data/lists';
import { installStaleChunkReload } from './data/staleChunkReload';
import { requestPersistentStorage } from './data/storage';
import { createAppRouter } from './router';
import './styles/global.css';

// Fire and forget: the app doesn't wait for, or depend on, the answer.
void requestPersistentStorage();
// After a deploy, reload instead of failing when the old version's route chunks are gone.
installStaleChunkReload();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found in index.html');

async function start(rootElement: HTMLElement) {
  // Before the router exists: an unstarted list moves to today (R17), so the first load and paint
  // already show the new date. If the URL (`#/lists/<old date>…`) pointed at the moved list,
  // rewrite it first, so the router opens the moved list instead of "List not found".
  const path = await prepareListsForStart(window.location.hash.slice(1));
  if (path !== undefined) window.history.replaceState(window.history.state, '', `#${path}`);

  const router = createAppRouter();
  createRoot(rootElement).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}

void start(rootElement);
