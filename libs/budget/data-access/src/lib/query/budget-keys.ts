// The only place query keys are built (CLAUDE.md section 8).
export const budgetKeys = {
  all: ['budget'] as const,
  categories: () => [...budgetKeys.all, 'categories'] as const,
  transactionsAll: () => [...budgetKeys.all, 'transactions'] as const,
  transactions: (month: string) =>
    [...budgetKeys.transactionsAll(), month] as const,
  transactionsYear: (year: string) =>
    [...budgetKeys.transactionsAll(), 'year', year] as const,
  planAll: () => [...budgetKeys.all, 'plan'] as const,
  plan: (month: string) => [...budgetKeys.planAll(), month] as const,
};
