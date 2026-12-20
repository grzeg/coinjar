// Secondary entry point (`@coinjar/budget-data-access/testing`) for feature
// tests: a seeded mock API served by msw in Node. Kept out of the main entry
// so `msw/node` never reaches the browser bundle.
export { TODAY, createMemoryStorage, createTestApi } from './testing/test-api';
