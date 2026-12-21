import { expect, test } from '@playwright/test';
import { AppShellPage } from './pages/app-shell.page.js';
import { CategoriesPage } from './pages/categories.page.js';
import { TransactionsPage } from './pages/transactions.page.js';

test.describe('adding a subcategory', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 24, 12));
  });

  test('lets the user record an expense in the new subcategory', async ({
    page,
  }) => {
    const app = new AppShellPage(page);
    const categories = new CategoriesPage(page);
    const transactions = new TransactionsPage(page);
    await categories.goto();

    await categories.addSubcategory('Jedzenie', 'Piekarnia');
    await expect(page.getByRole('dialog')).toBeHidden();

    await app.navLink('Transakcje').click();
    await transactions.addExpense({
      category: 'Jedzenie › Piekarnia',
      amount: '7,40',
      note: 'e2e chleb',
    });

    await expect(transactions.row('e2e chleb')).toContainText('Piekarnia');
    await expect(transactions.row('e2e chleb')).toContainText('7,40');
  });
});
