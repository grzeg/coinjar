import type { Page } from '@playwright/test';

export class CategoriesPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/categories');
  }

  async addSubcategory(parent: string, name: string) {
    await this.page
      .getByRole('button', { name: `Dodaj podkategorię w ${parent}` })
      .click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Nazwa').fill(name);
    await dialog.getByRole('button', { name: 'Zapisz' }).click();
  }
}
