// Public API of the budget data layer. Features use these hooks and never
// call fetch directly (CLAUDE.md section 8).
export { ApiError } from './lib/http/http-client';
export { connectSupabase } from './lib/api/budget-api';
export type { SupabaseConfig } from './lib/supabase/client';
export { startMockApi, type MockApiOptions } from './lib/mocks/browser';
export { budgetKeys } from './lib/query/budget-keys';
export * from './lib/categories/categories-queries';
export * from './lib/plan/plan-queries';
export * from './lib/transactions/transactions-queries';
export * from './lib/summary/summary-queries';
export * from './lib/grid/grid-queries';
export * from './lib/yearly/yearly-queries';
