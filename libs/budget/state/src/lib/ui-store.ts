import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface TransactionFilters {
  type: 'all' | 'income' | 'expense';
  /** 'all' or a category id. */
  categoryId: string;
  text: string;
}

export const defaultTransactionFilters: TransactionFilters = {
  type: 'all',
  categoryId: 'all',
  text: '',
};

interface UiState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  /** Top-level categories collapsed in the category tree (JSON-friendly array). */
  collapsedCategoryIds: string[];
  toggleCategoryCollapsed: (id: string) => void;
  /** Filters of the transaction list: session only, not persisted. */
  transactionFilters: TransactionFilters;
  setTransactionFilters: (patch: Partial<TransactionFilters>) => void;
  resetTransactionFilters: () => void;
  /** Pre-selects the category in the transaction form (fast entry). */
  lastCategoryId: string | null;
  setLastCategoryId: (id: string) => void;
}

// UI state only (CLAUDE.md section 8): never server data.
export const useUiStore = create<UiState>()(
  devtools(
    persist(
      (set) => ({
        themeMode: 'system',
        setThemeMode: (themeMode) => set({ themeMode }),
        collapsedCategoryIds: [],
        transactionFilters: defaultTransactionFilters,
        setTransactionFilters: (patch) =>
          set((state) => ({
            transactionFilters: { ...state.transactionFilters, ...patch },
          })),
        resetTransactionFilters: () =>
          set({ transactionFilters: defaultTransactionFilters }),
        lastCategoryId: null,
        setLastCategoryId: (lastCategoryId) => set({ lastCategoryId }),
        toggleCategoryCollapsed: (id) =>
          set((state) => ({
            collapsedCategoryIds: state.collapsedCategoryIds.includes(id)
              ? state.collapsedCategoryIds.filter((other) => other !== id)
              : [...state.collapsedCategoryIds, id],
          })),
      }),
      {
        name: 'coinjar-ui',
        partialize: (state) => ({
          themeMode: state.themeMode,
          collapsedCategoryIds: state.collapsedCategoryIds,
          lastCategoryId: state.lastCategoryId,
        }),
      },
    ),
    { name: 'ui-store', enabled: process.env.NODE_ENV !== 'production' },
  ),
);
