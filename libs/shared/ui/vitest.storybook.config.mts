import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Runs every story (render, `play` function, a11y check) in a real browser.
// Kept apart from vite.config.mts so the fast jsdom unit tests stay fast.
export default defineConfig({
  root: dirname,
  cacheDir: '../../../node_modules/.vite/libs/shared/ui-storybook',
  plugins: [
    react(),
    storybookTest({ configDir: path.join(dirname, '.storybook') }),
  ],
  test: {
    name: 'shared-ui-storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});
