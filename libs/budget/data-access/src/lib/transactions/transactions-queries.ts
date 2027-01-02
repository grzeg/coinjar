import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  Category,
  NewTransaction,
  Transaction,
} from '@coinjar/shared-domain';
import { trackEvent } from '@coinjar/shared-util';
import { budgetKeys } from '../query/budget-keys';
import { budgetApi, type BudgetApi } from '../api/budget-api';

export const transactionsQueryOptions = (month: string) =>
  queryOptions({
    queryKey: budgetKeys.transactions(month),
    queryFn: ({ signal }) => budgetApi().getTransactions(month, signal),
  });

export const yearTransactionsQueryOptions = (year: string) =>
  queryOptions({
    queryKey: budgetKeys.transactionsYear(year),
    queryFn: ({ signal }) => budgetApi().getYearTransactions(year, signal),
  });

export const useYearTransactions = (year: string) =>
  useQuery(yearTransactionsQueryOptions(year));

export const useTransactions = (month: string) =>
  useQuery(transactionsQueryOptions(month));

// A transaction can move between months, so every month list is refreshed.
function useInvalidateTransactions() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: budgetKeys.transactionsAll() });
}

/**
 * Optimistic add (CLAUDE.md section 8): the row appears at once, is rolled back
 * if the API fails, and the month is refetched either way.
 */
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<BudgetApi['createTransaction']>[0]) =>
      budgetApi().createTransaction(input),
    onMutate: async (transaction: NewTransaction) => {
      const queryKey = budgetKeys.transactions(transaction.date.slice(0, 7));
      // An in-flight refetch would overwrite the optimistic row.
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<Transaction[]>(queryKey);
      if (previous) {
        queryClient.setQueryData<Transaction[]>(queryKey, [
          ...previous,
          { ...transaction, id: crypto.randomUUID() },
        ]);
      }
      return { queryKey, previous };
    },
    onError: (_error, _transaction, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
    onSuccess: (_created, transaction) => {
      // Only the category type is reported: no amount, note or category name.
      // Forms need the category list, so it is in the cache; if it is not, the
      // event is skipped rather than guessed.
      const category = queryClient
        .getQueryData<Category[]>(budgetKeys.categories())
        ?.find(({ id }) => id === transaction.categoryId);
      if (category) {
        trackEvent('transaction_created', { type: category.type });
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: budgetKeys.transactionsAll() }),
  });
}

export function useUpdateTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({
    mutationFn: ({
      id,
      transaction,
    }: {
      id: string;
      transaction: NewTransaction;
    }) => budgetApi().updateTransaction(id, transaction),
    onSuccess: invalidate,
  });
}

/** Optimistic delete: the row disappears at once and comes back if the API fails. */
export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  const queryKey = budgetKeys.transactionsAll();
  return useMutation({
    mutationFn: (input: Parameters<BudgetApi['deleteTransaction']>[0]) =>
      budgetApi().deleteTransaction(input),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey });
      const snapshots = queryClient.getQueriesData<Transaction[]>({ queryKey });
      queryClient.setQueriesData<Transaction[]>({ queryKey }, (old) =>
        old?.filter((transaction) => transaction.id !== id),
      );
      return { snapshots };
    },
    onError: (_error, _id, context) => {
      context?.snapshots.forEach(([key, data]) =>
        queryClient.setQueryData(key, data),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
