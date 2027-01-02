import '@fontsource-variable/ibm-plex-sans';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { connectSupabase, startMockApi } from '@coinjar/budget-data-access';
import { AppProviders } from './app/AppProviders';
import { routes } from './app/routes';
import { startMonitoring } from './monitoring/app-insights';
// Imported for its side effect: validates env at startup (fails fast).
import { env } from './env';

// Not awaited: monitoring must not delay the first render.
void startMonitoring({
  connectionString: env.VITE_APPINSIGHTS_CONNECTION_STRING,
  version: env.VITE_APP_VERSION,
});

const router = createBrowserRouter(routes);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}
const root = createRoot(rootElement);

async function bootstrap() {
  // The data source must be up before the first request (CLAUDE.md section 3).
  if (env.supabase) {
    await connectSupabase(env.supabase);
  } else if (env.VITE_ENABLE_MSW) {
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
