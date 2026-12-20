import { getLeafCategories } from '@coinjar/shared-domain';
import { createTestApi } from '../testing/test-api';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from './categories/categories-api';
import { ApiError } from './http/http-client';
import { copyPlan, getPlan, setPlanEntry } from './plan/plan-api';
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  getYearTransactions,
  updateTransaction,
} from './transactions/transactions-api';

const { server, db } = createTestApi();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

const leaf = () =>
  getLeafCategories(db.state.categories).find((c) => c.type === 'expense');

describe('categories API', () => {
  it('returns the seeded, validated category list', async () => {
    const categories = await getCategories();

    expect(categories.length).toBe(db.state.categories.length);
  });

  it('creates a subcategory and rejects a duplicate name within the parent', async () => {
    const parent = db.state.categories.find((c) => c.name === 'Jedzenie');
    if (!parent) throw new Error('seed changed');
    const input = {
      name: 'Piekarnia',
      type: 'expense',
      parentId: parent.id,
      order: 99,
      archived: false,
    } as const;

    const created = await createCategory(input);
    expect(created.id).toBeTruthy();

    await expect(createCategory(input)).rejects.toMatchObject({ status: 422 });
  });

  it('archives instead of deleting a used category (409)', async () => {
    const used = db.state.transactions[0]?.categoryId;
    if (!used) throw new Error('seed changed');

    await expect(deleteCategory(used)).rejects.toMatchObject({ status: 409 });

    const archived = await updateCategory(used, { archived: true });
    expect(archived.archived).toBe(true);
  });

  it('deletes an unused category', async () => {
    const created = await createCategory({
      name: 'Tymczasowa',
      type: 'income',
      parentId: null,
      order: 50,
      archived: false,
    });

    await expect(deleteCategory(created.id)).resolves.toBeUndefined();
    await expect(deleteCategory(created.id)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('transactions API', () => {
  it('lists only the requested month', async () => {
    const september = await getTransactions('2026-09');

    expect(september.length).toBeGreaterThan(0);
    expect(september.every((t) => t.date.startsWith('2026-09'))).toBe(true);
  });

  it('lists a whole year', async () => {
    const year = await getYearTransactions('2026');

    expect(year.length).toBe(
      db.state.transactions.filter((t) => t.date.startsWith('2026-')).length,
    );
    expect(new Set(year.map((t) => t.date.slice(0, 7))).size).toBeGreaterThan(
      1,
    );
  });

  it('creates, updates and deletes a transaction', async () => {
    const category = leaf();
    if (!category) throw new Error('seed changed');
    const created = await createTransaction({
      date: '2026-09-24',
      amount: 1250,
      categoryId: category.id,
      note: 'Chleb',
    });

    expect(await getTransactions('2026-09')).toContainEqual(created);

    const updated = await updateTransaction(created.id, {
      date: '2026-09-23',
      amount: 1300,
      categoryId: category.id,
    });
    expect(updated).toMatchObject({
      id: created.id,
      amount: 1300,
      date: '2026-09-23',
    });

    await deleteTransaction(created.id);
    expect(await getTransactions('2026-09')).not.toContainEqual(updated);
  });

  it('rejects a transaction on a parent category (422)', async () => {
    const parent = db.state.categories.find((c) => c.name === 'Transport');
    if (!parent) throw new Error('seed changed');

    const error = await createTransaction({
      date: '2026-09-24',
      amount: 100,
      categoryId: parent.id,
    }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      message: expect.stringContaining('podkategorię'),
    });
  });
});

describe('plan API', () => {
  it('upserts an entry and copies a plan to another month', async () => {
    const category = leaf();
    if (!category) throw new Error('seed changed');

    await setPlanEntry({
      month: '2026-08',
      categoryId: category.id,
      planned: 5000,
    });
    await setPlanEntry({
      month: '2026-08',
      categoryId: category.id,
      planned: 7000,
    });
    const august = await getPlan('2026-08');
    expect(august.filter((p) => p.categoryId === category.id)).toEqual([
      { month: '2026-08', categoryId: category.id, planned: 7000 },
    ]);

    const copied = await copyPlan('2026-10', '2026-08');
    expect(copied).toHaveLength(august.length);
    expect(await getPlan('2026-10')).toEqual(copied);
  });
});

describe('chaos mode', () => {
  it('fails requests with 500 when the failure rate is hit', async () => {
    const chaotic = createTestApi({ failureRate: 1 });
    server.use(...chaotic.server.listHandlers());

    await expect(getCategories()).rejects.toMatchObject({ status: 500 });
    server.resetHandlers();
  });
});
