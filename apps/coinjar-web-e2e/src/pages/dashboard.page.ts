import type { Locator, Page } from '@playwright/test';

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async goto(month: string) {
    await this.page.goto(`/month/${month}`);
  }

  /** Expands a category unless it is already open (the state is not kept between visits). */
  async expand(category: string) {
    // Waits for the data to load: the toggle exists in either state.
    const toggle = this.page.getByRole('button', {
      name: new RegExp(`podkategorie ${category}$`),
    });
    await toggle.waitFor();
    if ((await toggle.getAttribute('aria-label'))?.startsWith('Pokaż')) {
      await toggle.click();
    }
  }

  /**
   * A row in the realisation list. Subcategory rows are nested inside their
   * parent's item, so the last match is the deepest one.
   */
  row(name: string): Locator {
    return this.page.getByRole('listitem').filter({ hasText: name }).last();
  }

  /** Actual amount of a row in grosze, read from its "actual / planned" text. */
  async actual(name: string): Promise<number> {
    const text = (await this.row(name).textContent()) ?? '';
    const match = new RegExp(
      `${name}([\\d\\s\\u00a0]+,\\d{2})\\s*zł\\s*/`,
    ).exec(text);
    if (!match?.[1]) {
      throw new Error(`No actual amount found for "${name}" in: ${text}`);
    }
    return Number(match[1].replace(/\D/g, ''));
  }

  /** Realisation (actual / planned) of a row as shown, in whole percent. */
  async percent(name: string): Promise<number> {
    const text = (await this.row(name).textContent()) ?? '';
    const match = /(\d+)%/.exec(text);
    if (!match?.[1]) {
      throw new Error(`No percentage found for "${name}" in: ${text}`);
    }
    return Number(match[1]);
  }
}
