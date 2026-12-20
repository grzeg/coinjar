import { TODAY, createMemoryStorage } from '../../testing/test-api';
import { createMockDb } from './mock-db';
import { createSeed } from './seed';

const createSeedForTest = () => createSeed(TODAY);

describe('createMockDb', () => {
  it('survives a "page reload": a second db reads what the first saved', () => {
    const storage = createMemoryStorage();
    const first = createMockDb({ storage, createSeed: createSeedForTest });

    first.state.transactions = first.state.transactions.slice(0, 3);
    first.save();

    const second = createMockDb({ storage, createSeed: createSeedForTest });
    expect(second.state.transactions).toHaveLength(3);
  });

  it('falls back to a fresh seed when stored data is invalid', () => {
    const storage = createMemoryStorage();
    storage.setItem('coinjar-mock-db', '{"categories":"nope"}');

    const db = createMockDb({ storage, createSeed: createSeedForTest });

    expect(db.state).toEqual(createSeedForTest());
  });

  it('works without any storage', () => {
    const db = createMockDb({
      storage: undefined,
      createSeed: createSeedForTest,
    });

    expect(db.state.categories.length).toBeGreaterThan(0);
    expect(() => db.save()).not.toThrow();
  });
});
