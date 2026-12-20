import { computeDailyGrid } from '@coinjar/shared-domain';
import { useCategories } from '../categories/categories-queries';
import { useTransactions } from '../transactions/transactions-queries';

/** The day-by-day grid of one month: queries in, `computeDailyGrid` result out. */
export function useDailyGrid(month: string) {
  const categories = useCategories();
  const transactions = useTransactions(month);

  const grid =
    categories.data && transactions.data
      ? computeDailyGrid({
          month,
          categories: categories.data,
          transactions: transactions.data,
        })
      : undefined;

  return {
    grid,
    isPending: categories.isPending || transactions.isPending,
    isError: categories.isError || transactions.isError,
    refetch: () => Promise.all([categories.refetch(), transactions.refetch()]),
  };
}
