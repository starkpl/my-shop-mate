import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import { installStaleChunkReload } from './data/staleChunkReload';
import { requestPersistentStorage } from './data/storage';
import { createAppRouter } from './router';
import './styles/global.css';

const router = createAppRouter();

// Fire and forget: the app doesn't wait for, or depend on, the answer.
void requestPersistentStorage();
// After a deploy, reload instead of failing when the old version's route chunks are gone.
installStaleChunkReload();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found in index.html');

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
