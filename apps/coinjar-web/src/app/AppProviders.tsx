import { useUiStore } from '@coinjar/budget-state';
import { darkTheme, lightTheme } from '@coinjar/shared-ui';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
  const themeMode = useUiStore((state) => state.themeMode);
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  return (
    <ThemeProvider theme={isDark ? darkTheme : lightTheme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
