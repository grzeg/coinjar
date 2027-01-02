import { http, HttpResponse } from 'msw/http';
import { setupServer } from 'msw/node';
import { createSupabaseClient } from './client';
import { createSupabaseApi } from './supabase-api';

const URL_BASE = 'http://supabase.test';
const rest = (table: string) => `${URL_BASE}/rest/v1/${table}`;

const HOUSEHOLD = '10000000-0000-4000-8000-000000000001';
const FOOD = '20000000-0000-4000-8000-000000000003';
const COFFEE = '20000000-0000-4000-8000-000000000005';
const FUEL = '20000000-0000-4000-8000-000000000007';

const categoryRow = (
  id: string,
  name: string,
  parent_id: string | null = null,
) => ({
  id,
  name,
  parent_id,
  household_id: HOUSEHOLD,
  type: 'expense',
  sort_order: 2,
  archived: false,
  color: null,
});

const transactionRow = (n: number) => ({
  id: `30000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  household_id: HOUSEHOLD,
  date: '2026-09-24',
  amount: 1250,
  category_id: COFFEE,
  note: null,
  member_id: null,
  created_by: null,
  created_at: '2026-09-24T10:00:00Z',
});

const page = (rows: unknown[], total = rows.length) =>
  HttpResponse.json(rows as object[], {
    headers: { 'content-range': `0-${rows.length}/${total}` },
  });

const server = setupServer(
  http.get(rest('household_members'), () =>
    HttpResponse.json([{ household_id: HOUSEHOLD }]),
  ),
  http.get(rest('categories'), () =>
    page([
      categoryRow(FOOD, 'Jedzenie'),
      categoryRow(COFFEE, 'Kawa', FOOD),
      categoryRow(FUEL, 'Paliwo'),
    ]),
  ),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const api = createSupabaseApi(
  createSupabaseClient({ url: URL_BASE, publishableKey: 'test-key' }),
);

describe('Supabase API', () => {
  it('maps category rows to the domain model', async () => {
    const [, coffee] = await api.getCategories();

    expect(coffee).toEqual({
      id: COFFEE,
      name: 'Kawa',
      type: 'expense',
      parentId: FOOD,
      order: 2,
      archived: false,
    });
  });

  it('asks for one month and reads past the response cap', async () => {
    const urls: URL[] = [];
    server.use(
      http.get(rest('transactions'), ({ request }) => {
        const url = new URL(request.url);
        urls.push(url);
        const offset = Number(url.searchParams.get('offset'));
        return page([transactionRow(offset)], 2);
      }),
    );

    const rows = await api.getTransactions('2026-12');

    expect(rows).toHaveLength(2);
    expect(rows[0]?.note).toBeUndefined();
    expect(urls[0]?.searchParams.getAll('date')).toEqual([
      'gte.2026-12-01',
      'lt.2027-01-01',
    ]);
  });

  it('sends only the granted columns, with the household', async () => {
    let body: unknown;
    server.use(
      http.post(rest('transactions'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(transactionRow(1), { status: 201 });
      }),
    );

    await api.createTransaction({
      date: '2026-09-24',
      amount: 1250,
      categoryId: COFFEE,
    });

    expect(body).toEqual({
      household_id: HOUSEHOLD,
      date: '2026-09-24',
      amount: 1250,
      category_id: COFFEE,
      note: null,
      member_id: null,
    });
  });

  it('refuses a transaction on a parent category without writing', async () => {
    await expect(
      api.createTransaction({
        date: '2026-09-24',
        amount: 1,
        categoryId: FOOD,
      }),
    ).rejects.toMatchObject({ name: 'ApiError', status: 422 });
  });

  it('turns a foreign key violation into a 409', async () => {
    server.use(
      http.delete(rest('categories'), () =>
        HttpResponse.json(
          { code: '23503', message: 'violates foreign key' },
          { status: 409 },
        ),
      ),
    );

    await expect(api.deleteCategory(FUEL)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('zarchiwizuj'),
    });
  });

  it('copies a plan by writing first, then deleting leftovers', async () => {
    const calls: string[] = [];
    const entry = (month: string, category_id: string) => ({
      household_id: HOUSEHOLD,
      month,
      category_id,
      planned: 500,
    });
    server.use(
      http.get(rest('budget_plan_entries'), ({ request }) =>
        new URL(request.url).searchParams.get('month') === 'eq.2026-08-01'
          ? page([entry('2026-08-01', COFFEE)])
          : page([entry('2026-09-01', FUEL)]),
      ),
      http.post(rest('budget_plan_entries'), () => {
        calls.push('upsert');
        return HttpResponse.json([entry('2026-09-01', COFFEE)]);
      }),
      http.delete(rest('budget_plan_entries'), ({ request }) => {
        const filter = new URL(request.url).searchParams.get('category_id');
        calls.push(`delete ${filter ?? ''}`);
        return HttpResponse.json([]);
      }),
    );

    const copied = await api.copyPlan('2026-09', '2026-08');

    expect(copied).toEqual([
      { month: '2026-09', categoryId: COFFEE, planned: 500 },
    ]);
    expect(calls).toEqual(['upsert', `delete in.(${FUEL})`]);
  });

  it('inserts a category with the household and snake_case columns', async () => {
    let body: unknown;
    server.use(
      http.post(rest('categories'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(categoryRow(FUEL, 'Myjnia', FOOD));
      }),
    );

    await api.createCategory({
      name: 'Myjnia',
      type: 'expense',
      parentId: FOOD,
      order: 3,
      archived: false,
    });

    expect(body).toEqual({
      household_id: HOUSEHOLD,
      name: 'Myjnia',
      type: 'expense',
      parent_id: FOOD,
      sort_order: 3,
      archived: false,
      color: null,
    });
  });

  it('patches only the given category columns', async () => {
    let body: unknown;
    server.use(
      http.patch(rest('categories'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(categoryRow(FUEL, 'Paliwo'));
      }),
    );

    await api.updateCategory(FUEL, { order: 5 });

    expect(body).toEqual({ sort_order: 5 });
  });

  it('updates a transaction without moving it to another household', async () => {
    let body: unknown;
    server.use(
      http.patch(rest('transactions'), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(transactionRow(1));
      }),
    );

    await api.updateTransaction(transactionRow(1).id, {
      date: '2026-09-24',
      amount: 1250,
      categoryId: COFFEE,
    });

    expect(body).not.toHaveProperty('household_id');
    expect(body).toMatchObject({ note: null, category_id: COFFEE });
  });

  it('reports a transaction that is already gone as 404', async () => {
    server.use(
      http.delete(rest('transactions'), () =>
        HttpResponse.json(
          { code: 'PGRST116', message: 'no rows' },
          { status: 406 },
        ),
      ),
    );

    await expect(
      api.deleteTransaction(transactionRow(1).id),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('upserts a plan entry on its primary key', async () => {
    let conflict: string | null = null;
    server.use(
      http.post(rest('budget_plan_entries'), ({ request }) => {
        conflict = new URL(request.url).searchParams.get('on_conflict');
        return HttpResponse.json({
          household_id: HOUSEHOLD,
          month: '2026-09-01',
          category_id: COFFEE,
          planned: 500,
        });
      }),
    );

    const entry = { month: '2026-09', categoryId: COFFEE, planned: 500 };

    await expect(api.setPlanEntry(entry)).resolves.toEqual(entry);
    expect(conflict).toBe('household_id,month,category_id');
  });

  it('asks for a whole calendar year', async () => {
    let dates: string[] = [];
    server.use(
      http.get(rest('transactions'), ({ request }) => {
        dates = new URL(request.url).searchParams.getAll('date');
        return page([]);
      }),
    );

    await api.getYearTransactions('2026');

    expect(dates).toEqual(['gte.2026-01-01', 'lt.2027-01-01']);
  });

  it('deletes nothing when writing the copied plan fails', async () => {
    let deleted = false;
    server.use(
      http.get(rest('budget_plan_entries'), () =>
        page([
          {
            household_id: HOUSEHOLD,
            month: '2026-08-01',
            category_id: COFFEE,
            planned: 500,
          },
        ]),
      ),
      http.post(rest('budget_plan_entries'), () =>
        HttpResponse.json({ code: 'XX000', message: 'boom' }, { status: 500 }),
      ),
      http.delete(rest('budget_plan_entries'), () => {
        deleted = true;
        return HttpResponse.json([]);
      }),
    );

    await expect(api.copyPlan('2026-09', '2026-08')).rejects.toMatchObject({
      status: 500,
    });
    expect(deleted).toBe(false);
  });
});
