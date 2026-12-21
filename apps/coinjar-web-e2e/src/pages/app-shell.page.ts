import type { Locator, Page } from '@playwright/test';

export class AppShellPage {
  readonly nav: Locator;

  constructor(private readonly page: Page) {
    this.nav = page.getByRole('navigation', { name: 'Główna nawigacja' });
  }

  async goto(path = '/') {
    await this.page.goto(path);
  }

  navLink(name: string): Locator {
    return this.nav.getByRole('link', { name });
  }

  heading(name: string): Locator {
    return this.page.getByRole('heading', { level: 1, name });
  }

  async previousMonth() {
    await this.page.getByRole('button', { name: 'Poprzedni miesiąc' }).click();
  }

  async nextMonth() {
    await this.page.getByRole('button', { name: 'Następny miesiąc' }).click();
  }

  /**
   * The visible month label, e.g. "wrzesień 2026". The switcher is rendered
   * twice (one copy is hidden at the current viewport size).
   */
  monthLabel(label: string): Locator {
    return this.page
      .getByText(label, { exact: true })
      .filter({ visible: true });
  }
}
