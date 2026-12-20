import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface UiState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  /** Top-level categories collapsed in the category tree (JSON-friendly array). */
  collapsedCategoryIds: string[];
  toggleCategoryCollapsed: (id: string) => void;
}

// UI state only (CLAUDE.md section 8): never server data.
export const useUiStore = create<UiState>()(
  devtools(
    persist(
      (set) => ({
        themeMode: 'system',
        setThemeMode: (themeMode) => set({ themeMode }),
        collapsedCategoryIds: [],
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
        }),
      },
    ),
    { name: 'ui-store', enabled: process.env.NODE_ENV !== 'production' },
  ),
);
