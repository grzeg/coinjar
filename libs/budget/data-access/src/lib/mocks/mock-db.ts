import {
  budgetPlanEntrySchema,
  categoryListSchema,
  transactionSchema,
} from '@coinjar/shared-domain';
import { z } from 'zod';
import type { SeedData } from './seed';

const STORAGE_KEY = 'coinjar-mock-db';

const storedSchema = z.object({
  categories: categoryListSchema,
  transactions: z.array(transactionSchema),
  plan: z.array(budgetPlanEntrySchema),
});

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface MockDb {
  /** Mutable in-memory state. Call `save()` after changing it. */
  state: SeedData;
  save: () => void;
}

/**
 * In-memory "database" that survives a page reload through `localStorage`
 * (CLAUDE.md section 3). Stored data is validated; anything invalid
 * (an older shape, hand-edited JSON) is replaced by a fresh seed.
 */
export function createMockDb(options: {
  storage: StorageLike | undefined;
  createSeed: () => SeedData;
}): MockDb {
  const { storage, createSeed } = options;

  const load = (): SeedData => {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = storedSchema.safeParse(JSON.parse(raw));
        if (parsed.success) return parsed.data;
      } catch {
        // Corrupt JSON: fall through to a fresh seed.
      }
    }
    return createSeed();
  };

  const db: MockDb = {
    state: load(),
    save: () => storage?.setItem(STORAGE_KEY, JSON.stringify(db.state)),
  };
  db.save();
  return db;
}
