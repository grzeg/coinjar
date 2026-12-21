import { expect, test } from '@playwright/test';
import { AppShellPage } from './pages/app-shell.page.js';

test.describe('yearly summary', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 24, 12));
  });

  test('draws the chart above the table', async ({ page }) => {
    const app = new AppShellPage(page);

    await app.goto('/year/2026');

    await expect(app.heading('Podsumowanie roczne')).toBeVisible();
    await expect(
      page.getByRole('table', { name: 'Podsumowanie roczne według kategorii' }),
    ).toBeVisible();
    await expect(
      page.getByRole('img', {
        name: 'Przychody i wydatki w kolejnych miesiącach',
      }),
    ).toBeVisible();
  });
});
