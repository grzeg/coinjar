import '@fontsource-variable/ibm-plex-sans';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import type { Preview } from '@storybook/react-vite';
import { darkTheme, lightTheme } from '../src/lib/theme/theme';

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Colour mode',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: ['light', 'dark'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => (
      <ThemeProvider
        theme={context.globals['theme'] === 'dark' ? darkTheme : lightTheme}
      >
        <CssBaseline enableColorScheme />
        <Story />
      </ThemeProvider>
    ),
  ],
  parameters: {
    layout: 'centered',
    // The MUI theme paints the canvas, so the Storybook background tool is off.
    backgrounds: { disabled: true },
    // Accessibility violations fail the Vitest run, not only show in the panel.
    a11y: { test: 'error' },
  },
};

export default preview;
