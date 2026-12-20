import type { Category, Transaction } from '@coinjar/shared-domain';
import { filterTransactions, sumTransactions } from './transaction-filters';

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const category = (
  n: number,
  name: string,
  type: Category['type'],
): Category => ({
  id: id(n),
  name,
  type,
  parentId: null,
  order: n,
  archived: false,
});
const tx = (
  n: number,
  categoryN: number,
  amount: number,
  note?: string,
): Transaction => ({
  id: id(100 + n),
  date: '2026-09-10',
  amount,
  categoryId: id(categoryN),
  ...(note ? { note } : {}),
});

const categories = [
  category(1, 'Kawa', 'expense'),
  category(2, 'Wynagrodzenie', 'income'),
];
const transactions = [
  tx(1, 1, 1200, 'Latte z mlekiem'),
  tx(2, 1, 900),
  tx(3, 2, 500000, 'Wypłata'),
];
const all = { type: 'all', categoryId: 'all', text: '' } as const;

describe('filterTransactions', () => {
  it('returns everything for the default filters', () => {
    expect(filterTransactions(transactions, categories, all)).toHaveLength(3);
  });

  it('filters by type, derived from the category', () => {
    expect(
      filterTransactions(transactions, categories, { ...all, type: 'income' }),
    ).toEqual([transactions[2]]);
    expect(
      filterTransactions(transactions, categories, { ...all, type: 'expense' }),
    ).toHaveLength(2);
  });

  it('filters by category', () => {
    expect(
      filterTransactions(transactions, categories, {
        ...all,
        categoryId: id(2),
      }),
    ).toEqual([transactions[2]]);
  });

  it('searches the note and the category name, ignoring case and diacritics-free input', () => {
    expect(
      filterTransactions(transactions, categories, { ...all, text: 'LATTE' }),
    ).toEqual([transactions[0]]);
    expect(
      filterTransactions(transactions, categories, { ...all, text: 'kaw' }),
    ).toHaveLength(2);
    expect(
      filterTransactions(transactions, categories, { ...all, text: 'xyz' }),
    ).toEqual([]);
  });

  it('combines filters', () => {
    expect(
      filterTransactions(transactions, categories, {
        type: 'expense',
        categoryId: id(1),
        text: 'latte',
      }),
    ).toEqual([transactions[0]]);
  });
});

describe('sumTransactions', () => {
  it('sums income and expenses separately, in grosze', () => {
    expect(sumTransactions(transactions, categories)).toEqual({
      income: 500000,
      expenses: 2100,
      balance: 497900,
    });
  });
});
