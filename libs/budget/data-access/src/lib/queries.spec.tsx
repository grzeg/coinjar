import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { createTestApi } from '../testing/test-api';
import {
  useCreateTransaction,
  useDeleteTransaction,
  useTransactions,
} from './transactions/transactions-queries';
import { useCategories } from './categories/categories-queries';
import { useMonthlySummary } from './summary/summary-queries';
import { useYearlySummary } from './yearly/yearly-queries';

const { server, db } = createTestApi();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

function wrapper() {
  // Fresh client per test, no retries: failures show up immediately.
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

describe('query hooks', () => {
  it('useCategories loads the category list', async () => {
    const { result } = renderHook(() => useCategories(), {
      wrapper: wrapper(),
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBe(db.state.categories.length);
  });

  it('creating a transaction refreshes the month list', async () => {
    const { result } = renderHook(
      () => ({
        list: useTransactions('2026-09'),
        create: useCreateTransaction(),
      }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const before = result.current.list.data?.length ?? 0;
    const leafId = db.state.transactions[0]?.categoryId;
    if (!leafId) throw new Error('seed changed');

    result.current.create.mutate({
      date: '2026-09-24',
      amount: 4200,
      categoryId: leafId,
    });

    await waitFor(() =>
      expect(result.current.list.data?.length).toBe(before + 1),
    );
  });

  describe('optimistic updates', () => {
    afterEach(() => server.resetHandlers());

    // The response is held back until `release()`, so the test can look at the
    // optimistic state while the request is still in flight.
    function failWith500(method: 'post' | 'delete', path: string) {
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http[method](path, async () => {
          await gate;
          return HttpResponse.json({ message: 'boom' }, { status: 500 });
        }),
      );
      return release;
    }

    it('shows a created transaction before the API answers, then rolls back on failure', async () => {
      const release = failWith500('post', '*/api/transactions');
      const { result } = renderHook(
        () => ({
          list: useTransactions('2026-09'),
          create: useCreateTransaction(),
        }),
        { wrapper: wrapper() },
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
      const before = result.current.list.data?.length ?? 0;
      const leafId = db.state.transactions[0]?.categoryId;
      if (!leafId) throw new Error('seed changed');

      act(() => {
        result.current.create.mutate({
          date: '2026-09-24',
          amount: 999,
          categoryId: leafId,
        });
      });

      // Optimistic: visible while the request is still in flight.
      await waitFor(() =>
        expect(result.current.list.data?.length).toBe(before + 1),
      );
      // Failure: rolled back.
      release();
      await waitFor(() => expect(result.current.create.isError).toBe(true));
      await waitFor(() =>
        expect(result.current.list.data?.length).toBe(before),
      );
    });

    it('removes a transaction at once and restores it when the delete fails', async () => {
      const release = failWith500('delete', '*/api/transactions/:id');
      const { result } = renderHook(
        () => ({
          list: useTransactions('2026-09'),
          remove: useDeleteTransaction(),
        }),
        { wrapper: wrapper() },
      );
      await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
      const target = result.current.list.data?.[0];
      if (!target) throw new Error('seed changed');
      const before = result.current.list.data?.length ?? 0;

      act(() => {
        result.current.remove.mutate(target.id);
      });

      await waitFor(() =>
        expect(result.current.list.data?.length).toBe(before - 1),
      );
      release();
      await waitFor(() => expect(result.current.remove.isError).toBe(true));
      await waitFor(() =>
        expect(result.current.list.data?.some((t) => t.id === target.id)).toBe(
          true,
        ),
      );
    });
  });

  it('useMonthlySummary combines categories, transactions and plan', async () => {
    const { result } = renderHook(() => useMonthlySummary('2026-09'), {
      wrapper: wrapper(),
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.summary).toBeDefined());

    const { summary } = result.current;
    expect(summary?.plannedIncome).toBeGreaterThan(0);
    expect(summary?.actualExpenses).toBeGreaterThan(0);
    // Totals agree with what the API holds for that month.
    const expected = db.state.transactions
      .filter((t) => t.date.startsWith('2026-09'))
      .reduce((sum, t) => sum + t.amount, 0);
    expect((summary?.actualIncome ?? 0) + (summary?.actualExpenses ?? 0)).toBe(
      expected,
    );
  });

  it('useYearlySummary builds twelve months from the year endpoint', async () => {
    const { result } = renderHook(() => useYearlySummary('2026'), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.summary).toBeDefined());

    const { summary } = result.current;
    expect(summary?.balance.months).toHaveLength(12);
    const all = db.state.transactions
      .filter((t) => t.date.startsWith('2026-'))
      .reduce((sum, t) => sum + t.amount, 0);
    expect((summary?.income.total ?? 0) + (summary?.expenses.total ?? 0)).toBe(
      all,
    );
  });
});
