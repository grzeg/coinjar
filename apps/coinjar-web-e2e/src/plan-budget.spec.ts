import { expect, test } from '@playwright/test';
import { AppShellPage } from './pages/app-shell.page.js';
import { DashboardPage } from './pages/dashboard.page.js';
import { PlanPage } from './pages/plan.page.js';

/** 1250 gr -> "12,50" */
function formatAmount(grosze: number): string {
  return (grosze / 100).toFixed(2).replace('.', ',');
}

test.describe('planning a budget', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 24, 12));
  });

  test('shows the realisation percentage on the dashboard', async ({
    page,
  }) => {
    const app = new AppShellPage(page);
    const plan = new PlanPage(page);
    const dashboard = new DashboardPage(page);
    await dashboard.goto('2026-09');
    await dashboard.expand('Jedzenie');
    const actual = await dashboard.actual('Kawa');

    await app.navLink('Plan').click();
    // A plan of twice the actual amount means exactly 50% realised.
    await plan.setPlanned('Kawa', formatAmount(actual * 2));

    await app.navLink('Pulpit').click();
    await dashboard.expand('Jedzenie');

    await expect.poll(() => dashboard.percent('Kawa')).toBe(50);
  });
});
