import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { NewTransaction } from '@coinjar/shared-domain';
import { budgetKeys } from '../query/budget-keys';
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from './transactions-api';

export const transactionsQueryOptions = (month: string) =>
  queryOptions({
    queryKey: budgetKeys.transactions(month),
    queryFn: ({ signal }) => getTransactions(month, signal),
  });

export const useTransactions = (month: string) =>
  useQuery(transactionsQueryOptions(month));

// A transaction can move between months, so every month list is refreshed.
// Optimistic updates with rollback are added with the Transactions feature.
function useInvalidateTransactions() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: budgetKeys.transactionsAll() });
}

export function useCreateTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({ mutationFn: createTransaction, onSuccess: invalidate });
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
    }) => updateTransaction(id, transaction),
    onSuccess: invalidate,
  });
}

export function useDeleteTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({ mutationFn: deleteTransaction, onSuccess: invalidate });
}
