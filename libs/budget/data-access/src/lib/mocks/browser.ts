import { createHandlers } from './handlers';
import { createMockDb } from './mock-db';
import { createSeed } from './seed';

export interface MockApiOptions {
  /** Random 500 errors, to practise error states (`VITE_API_CHAOS`). */
  chaos: boolean;
}

/**
 * Starts the mock API in the browser (CLAUDE.md section 3). msw is imported
 * dynamically, so it stays out of the bundle path when mocking is off.
 * The app itself never knows the backend is a mock.
 */
export async function startMockApi({ chaos }: MockApiOptions): Promise<void> {
  const { setupWorker } = await import('msw/browser');

  const db = createMockDb({
    storage: globalThis.localStorage,
    createSeed: () => createSeed(new Date()),
  });
  const handlers = createHandlers(db, {
    // 200–600 ms, like a real network.
    delayMs: () => 200 + Math.floor(Math.random() * 400),
    failureRate: chaos ? 0.15 : 0,
    random: Math.random,
  });

  await setupWorker(...handlers).start({
    // Vite assets, fonts and HMR are not ours to mock.
    onUnhandledFrame: 'bypass',
  });
}
