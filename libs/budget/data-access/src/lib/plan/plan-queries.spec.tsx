import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import type { ReactNode } from 'react';
import { createTestApi } from '../../testing/test-api';
import { budgetKeys } from '../query/budget-keys';
import { useCopyPlan } from './plan-queries';

const { server } = createTestApi();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('useCopyPlan', () => {
  // A copy can fail half-way (the Supabase adapter writes, then deletes).
  it('refreshes the plan when the copy fails', async () => {
    server.use(
      http.post('*/api/plan/:month/copy-from/:fromMonth', () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useCopyPlan(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    await act(() =>
      expect(
        result.current.mutateAsync({
          month: '2026-09',
          fromMonth: '2026-08',
        }),
      ).rejects.toThrow('boom'),
    );

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: budgetKeys.plan('2026-09'),
    });
  });
});
