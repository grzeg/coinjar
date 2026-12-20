import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../../node_modules/.vite/libs/budget/feature-transactions',
  plugins: [react()],
  // Uncomment this if you are using workers.
  // worker: {
  //  plugins: [],
  // },
  test: {
    name: 'budget-feature-transactions',
    watch: false,
    passWithNoTests: true,
    // jsdom role queries are slow on big tables and CI runners are busy.
    testTimeout: 20000,
    setupFiles: [
      '../../../tools/test-setup/memory-local-storage.ts',
      './src/test-setup.ts',
    ],
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
