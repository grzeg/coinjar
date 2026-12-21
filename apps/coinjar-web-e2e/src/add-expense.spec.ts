import { expect, test } from '@playwright/test';
import { AppShellPage } from './pages/app-shell.page.js';
import { DashboardPage } from './pages/dashboard.page.js';
import { TransactionsPage } from './pages/transactions.page.js';

test.describe('adding an expense', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 24, 12));
  });

  test('shows the new expense on the dashboard', async ({ page }) => {
    const app = new AppShellPage(page);
    const transactions = new TransactionsPage(page);
    const dashboard = new DashboardPage(page);
    await dashboard.goto('2026-09');
    await dashboard.expand('Jedzenie');
    const before = await dashboard.actual('Kawa');
    await app.navLink('Transakcje').click();

    await transactions.addExpense({
      category: 'Jedzenie › Kawa',
      amount: '12,50',
      note: 'e2e kawa',
    });

    await expect(transactions.row('e2e kawa')).toContainText('12,50');

    await app.navLink('Pulpit').click();
    await dashboard.expand('Jedzenie');

    await expect.poll(() => dashboard.actual('Kawa')).toBe(before + 1250);
  });
});
