import { setTelemetrySink, type TelemetrySink } from '@coinjar/shared-util';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { createTestApi } from '../../testing/test-api';
import { useCategories } from '../categories/categories-queries';
import { useCreateTransaction } from './transactions-queries';

const { server, db } = createTestApi();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => ({ categories: useCategories(), create: useCreateTransaction() }),
    { wrapper },
  );
}

describe('transaction_created telemetry', () => {
  let sink: TelemetrySink;

  beforeEach(() => {
    sink = { trackEvent: vi.fn(), reportError: vi.fn() };
    setTelemetrySink(sink);
  });

  afterEach(() => {
    setTelemetrySink(null);
    server.resetHandlers();
  });

  it('reports the category type and nothing else once the API accepted it', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.categories.isSuccess).toBe(true));
    const expense = db.state.categories.find(
      (c) => c.type === 'expense' && c.parentId !== null,
    );
    if (!expense) throw new Error('seed changed');

    act(() => {
      result.current.create.mutate({
        date: '2026-09-24',
        amount: 4200,
        categoryId: expense.id,
        note: 'private note',
      });
    });

    await waitFor(() =>
      expect(sink.trackEvent).toHaveBeenCalledWith('transaction_created', {
        type: 'expense',
      }),
    );
    expect(sink.trackEvent).toHaveBeenCalledTimes(1);
  });

  it('reports nothing when the API refuses the transaction', async () => {
    server.use(
      http.post('*/api/transactions', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.categories.isSuccess).toBe(true));
    const categoryId = db.state.categories[0]?.id;
    if (!categoryId) throw new Error('seed changed');

    act(() => {
      result.current.create.mutate({
        date: '2026-09-24',
        amount: 4200,
        categoryId,
      });
    });

    await waitFor(() => expect(result.current.create.isError).toBe(true));
    expect(sink.trackEvent).not.toHaveBeenCalled();
  });
});
