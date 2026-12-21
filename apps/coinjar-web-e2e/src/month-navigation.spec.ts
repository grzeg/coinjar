import { expect, test } from '@playwright/test';
import { AppShellPage } from './pages/app-shell.page.js';

test.describe('month navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 24, 12));
  });

  test('steps to the next and previous month and keeps the section', async ({
    page,
  }) => {
    const app = new AppShellPage(page);
    await app.goto('/month/2026-09/plan');
    await expect(app.monthLabel('wrzesień 2026')).toBeVisible();

    await app.nextMonth();

    await expect(page).toHaveURL('/month/2026-10/plan');
    await expect(app.monthLabel('październik 2026')).toBeVisible();
    await expect(app.heading('Plan budżetu')).toBeVisible();

    await app.previousMonth();
    await app.previousMonth();

    await expect(page).toHaveURL('/month/2026-08/plan');
    await expect(app.monthLabel('sierpień 2026')).toBeVisible();
  });

  test('crosses the year boundary', async ({ page }) => {
    const app = new AppShellPage(page);
    await app.goto('/month/2026-01');

    await app.previousMonth();

    await expect(page).toHaveURL('/month/2025-12');
    await expect(app.monthLabel('grudzień 2025')).toBeVisible();

    await app.nextMonth();

    await expect(page).toHaveURL('/month/2026-01');
  });

  test('shows data for the seeded month and an empty state for a later one', async ({
    page,
  }) => {
    const app = new AppShellPage(page);
    await app.goto('/month/2026-09');
    await expect(page.getByLabel('Podsumowanie miesiąca')).toBeVisible();

    await app.nextMonth();

    await expect(
      page.getByText('Ten miesiąc jest jeszcze pusty'),
    ).toBeVisible();
  });
});
