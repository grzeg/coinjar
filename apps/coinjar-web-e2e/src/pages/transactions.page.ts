import type { Locator, Page } from '@playwright/test';

export class TransactionsPage {
  readonly table: Locator;

  constructor(private readonly page: Page) {
    this.table = page.getByRole('table', { name: 'Lista transakcji' });
  }

  async goto(month: string) {
    await this.page.goto(`/month/${month}/transactions`);
  }

  async addExpense({
    category,
    amount,
    note,
  }: {
    category: string;
    amount: string;
    note?: string;
  }) {
    await this.page
      .getByRole('combobox', { name: 'Kategoria' })
      .first()
      .click();
    await this.page.getByRole('option', { name: category }).click();
    await this.page.getByLabel('Kwota').fill(amount);
    if (note) {
      await this.page.getByLabel('Notatka').fill(note);
    }
    await this.page.getByRole('button', { name: 'Dodaj' }).click();
  }

  row(text: string | RegExp): Locator {
    return this.table.getByRole('row').filter({ hasText: text });
  }
}
