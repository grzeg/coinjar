import { setupServer } from 'msw/node';
import { createHandlers } from '../lib/mocks/handlers';
import { createMockDb } from '../lib/mocks/mock-db';
import { createSeed } from '../lib/mocks/seed';

/** "Today" for all data-access tests: the reference month from CLAUDE.md section 6. */
export const TODAY = new Date(2026, 8, 24);

export function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

/** A fresh mock API (seeded db, no latency) served by msw in Node. */
export function createTestApi(options: { failureRate?: number } = {}) {
  const storage = createMemoryStorage();
  const db = createMockDb({ storage, createSeed: () => createSeed(TODAY) });
  const server = setupServer(
    ...createHandlers(db, {
      delayMs: () => 0,
      failureRate: options.failureRate ?? 0,
      random: () => 0,
    }),
  );
  return { db, server, storage };
}
