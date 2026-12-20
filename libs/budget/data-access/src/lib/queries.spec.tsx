import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createTestApi } from '../testing/test-api';
import {
  useCreateTransaction,
  useTransactions,
} from './transactions/transactions-queries';
import { useCategories } from './categories/categories-queries';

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
});
