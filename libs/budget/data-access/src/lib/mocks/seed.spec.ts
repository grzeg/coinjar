import {
  categoryListSchema,
  getLeafCategories,
  transactionSchema,
} from '@coinjar/shared-domain';
import { TODAY } from '../../testing/test-api';
import { createSeed } from './seed';

describe('createSeed', () => {
  const seed = createSeed(TODAY);
  const leafIds = new Set(getLeafCategories(seed.categories).map((c) => c.id));

  it('is deterministic', () => {
    expect(createSeed(TODAY)).toEqual(seed);
  });

  it('builds a valid category tree from the spreadsheet structure', () => {
    expect(categoryListSchema.safeParse(seed.categories).success).toBe(true);
    expect(seed.categories.filter((c) => c.type === 'income')).toHaveLength(9);
    expect(seed.categories.find((c) => c.name === 'Kawa')).toBeDefined();
  });

  it('creates about 40 valid transactions in the current and previous month on leaf categories', () => {
    expect(seed.transactions.length).toBeGreaterThanOrEqual(35);
    expect(seed.transactions.length).toBeLessThanOrEqual(50);
    for (const transaction of seed.transactions) {
      expect(transactionSchema.safeParse(transaction).success).toBe(true);
      expect(leafIds.has(transaction.categoryId)).toBe(true);
      expect(['2026-08', '2026-09']).toContain(transaction.date.slice(0, 7));
    }
  });

  it('never dates a transaction after today', () => {
    expect(seed.transactions.every((t) => t.date <= '2026-09-24')).toBe(true);
  });

  it('plans only leaf categories, for both months', () => {
    expect(new Set(seed.plan.map((p) => p.month))).toEqual(
      new Set(['2026-08', '2026-09']),
    );
    expect(seed.plan.every((p) => leafIds.has(p.categoryId))).toBe(true);
  });
});
