import { useUiStore } from './ui-store';

describe('useUiStore', () => {
  it('defaults to the system theme and changes it', () => {
    expect(useUiStore.getState().themeMode).toBe('system');

    useUiStore.getState().setThemeMode('dark');

    expect(useUiStore.getState().themeMode).toBe('dark');
  });

  it('persists only the theme mode', () => {
    useUiStore.getState().setThemeMode('light');

    const stored = JSON.parse(localStorage.getItem('coinjar-ui') ?? '{}');
    expect(stored.state).toEqual({ themeMode: 'light' });
  });
});
