import type { Locator, Page } from '@playwright/test';

export class DashboardPage {
  constructor(private readonly page: Page) {}

  async goto(month: string) {
    await this.page.goto(`/month/${month}`);
  }

  async expand(category: string) {
    await this.page
      .getByRole('button', { name: `Pokaż podkategorie ${category}` })
      .click();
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
}
