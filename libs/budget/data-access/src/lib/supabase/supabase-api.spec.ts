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
});
