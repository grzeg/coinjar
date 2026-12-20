import { useUiStore } from '@coinjar/budget-state';
import { darkTheme, lightTheme } from '@coinjar/shared-ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { ReactNode } from 'react';

const appQueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

interface AppProvidersProps {
  children: ReactNode;
  /** Tests pass a fresh client per test; the app uses the shared one. */
  queryClient?: QueryClient;
}

export function AppProviders({
  children,
  queryClient = appQueryClient,
}: AppProvidersProps) {
  const themeMode = useUiStore((state) => state.themeMode);
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={isDark ? darkTheme : lightTheme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
