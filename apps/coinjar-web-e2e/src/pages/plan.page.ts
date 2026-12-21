import type { Page } from '@playwright/test';

export class PlanPage {
  constructor(private readonly page: Page) {}

  async goto(month: string) {
    await this.page.goto(`/month/${month}/plan`);
  }

  /** Saves on Enter (the field also saves on blur). */
  async setPlanned(category: string, amount: string) {
    const field = this.page.getByRole('textbox', { name: `Plan: ${category}` });
    await field.fill(amount);
    await field.press('Enter');
  }
}
