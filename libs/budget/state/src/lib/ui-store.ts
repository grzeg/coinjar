import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface UiState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

// UI state only (CLAUDE.md section 8): never server data.
export const useUiStore = create<UiState>()(
  devtools(
    persist(
      (set) => ({
        themeMode: 'system',
        setThemeMode: (themeMode) => set({ themeMode }),
      }),
      {
        name: 'coinjar-ui',
        partialize: (state) => ({ themeMode: state.themeMode }),
      },
    ),
    { name: 'ui-store', enabled: process.env.NODE_ENV !== 'production' },
  ),
);
