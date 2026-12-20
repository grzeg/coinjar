import { useUiStore } from './ui-store';

describe('useUiStore', () => {
  it('defaults to the system theme and changes it', () => {
    expect(useUiStore.getState().themeMode).toBe('system');

    useUiStore.getState().setThemeMode('dark');

    expect(useUiStore.getState().themeMode).toBe('dark');
  });

  it('persists only preferences, not the list filters', () => {
    useUiStore.getState().setThemeMode('light');

    const stored = JSON.parse(localStorage.getItem('coinjar-ui') ?? '{}');
    expect(stored.state).toEqual({
      themeMode: 'light',
      collapsedCategoryIds: [],
      lastCategoryId: null,
    });
  });

  it('toggles a collapsed category', () => {
    useUiStore.setState({ collapsedCategoryIds: [] });

    useUiStore.getState().toggleCategoryCollapsed('a');
    useUiStore.getState().toggleCategoryCollapsed('b');
    expect(useUiStore.getState().collapsedCategoryIds).toEqual(['a', 'b']);

    useUiStore.getState().toggleCategoryCollapsed('a');
    expect(useUiStore.getState().collapsedCategoryIds).toEqual(['b']);
  });

  it('merges filter changes and resets them', () => {
    useUiStore.getState().setTransactionFilters({ type: 'expense' });
    useUiStore.getState().setTransactionFilters({ text: 'kawa' });
    expect(useUiStore.getState().transactionFilters).toEqual({
      type: 'expense',
      categoryId: 'all',
      text: 'kawa',
    });

    useUiStore.getState().resetTransactionFilters();
    expect(useUiStore.getState().transactionFilters).toEqual({
      type: 'all',
      categoryId: 'all',
      text: '',
    });
  });

  it('remembers the last used category', () => {
    useUiStore.getState().setLastCategoryId('cat-1');
    expect(useUiStore.getState().lastCategoryId).toBe('cat-1');
  });
});
