import {
  transactionSchema,
  type NewTransaction,
  type Transaction,
} from '@coinjar/shared-domain';
import { z } from 'zod';
import { request, requestVoid } from '../http/http-client';

const transactionListSchema = z.array(transactionSchema);

export function getTransactions(
  month: string,
  signal?: AbortSignal,
): Promise<Transaction[]> {
  return request(
    `/transactions?month=${encodeURIComponent(month)}`,
    transactionListSchema,
    { signal },
  );
}

/** Every transaction of one calendar year ('YYYY'). */
export function getYearTransactions(
  year: string,
  signal?: AbortSignal,
): Promise<Transaction[]> {
  return request(
    `/transactions?year=${encodeURIComponent(year)}`,
    transactionListSchema,
    { signal },
  );
}

export function createTransaction(
  transaction: NewTransaction,
): Promise<Transaction> {
  return request('/transactions', transactionSchema, {
    method: 'POST',
    body: transaction,
  });
}

export function updateTransaction(
  id: string,
  transaction: NewTransaction,
): Promise<Transaction> {
  return request(`/transactions/${id}`, transactionSchema, {
    method: 'PUT',
    body: transaction,
  });
}

export function deleteTransaction(id: string): Promise<void> {
  return requestVoid(`/transactions/${id}`, { method: 'DELETE' });
}
