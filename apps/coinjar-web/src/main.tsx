import '@fontsource-variable/ibm-plex-sans';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { startMockApi } from '@coinjar/budget-data-access';
import { AppProviders } from './app/AppProviders';
import { routes } from './app/routes';
// Imported for its side effect: validates env at startup (fails fast).
import { env } from './env';

const router = createBrowserRouter(routes);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}
const root = createRoot(rootElement);

async function bootstrap() {
  // The mock API must be up before the first request (CLAUDE.md section 3).
  if (env.VITE_ENABLE_MSW) {
    await startMockApi({ chaos: env.VITE_API_CHAOS });
  }

  root.render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

void bootstrap();
