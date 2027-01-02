import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export interface SupabaseConfig {
  url: string;
  /** Public key, protected by RLS. Never the secret / service_role key. */
  publishableKey: string;
}

export type BudgetSupabaseClient = SupabaseClient<Database>;

export function createSupabaseClient({
  url,
  publishableKey,
}: SupabaseConfig): BudgetSupabaseClient {
  return createClient<Database>(url, publishableKey);
}
