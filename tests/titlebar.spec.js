import { test, expect } from '@playwright/test';
import { APP, ready, box, token, sampleFrames } from './helpers.js';

test('titlebar.height: the title bar is the titlebar token high', async ({ page }) => {
  await page.goto(APP);
  const height = (await box(page.locator('.ws-titlebar'))).height;
  expect(height).toBe(await token(page, 'size-titlebar'));
});

test('titlebar.lead-matches-columns: the leading area is exactly rail + sidebar wide, also mid-animation', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  const measure = `() => {
    const lead = document.querySelector('.ws-titlebar__lead').getBoundingClientRect();
    const rail = document.querySelector('.ws-rail').getBoundingClientRect();
    const side = document.querySelector('.ws-sidebar').getBoundingClientRect();
    return { lead: lead.width, sum: rail.width + side.width };
  }`;
  const check = (samples) => {
    for (const s of samples) expect(Math.abs(s.lead - s.sum)).toBeLessThanOrEqual(0.5);
  };
  const toggle = page.locator('[data-ws-sidebar-toggle]');
  await toggle.click();
  const collapsing = await sampleFrames(page, measure, 500);
  check(collapsing);
  // It really animated: intermediate widths were seen.
  expect(new Set(collapsing.map((s) => Math.round(s.lead))).size).toBeGreaterThan(3);
  await toggle.click();
  check(await sampleFrames(page, measure, 500));
});

test('titlebar.toggle-reachable: the sidebar toggle stays visible and clickable when collapsed', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  const toggle = page.locator('[data-ws-sidebar-toggle]');
  await toggle.click();
  await page.waitForTimeout(500);
  await expect(toggle).toBeVisible();
  const t = await box(toggle);
  const rail = await box(page.locator('.ws-rail'));
  // Centred over the rail.
  expect(Math.abs(t.x + t.width / 2 - (rail.x + rail.width / 2))).toBeLessThanOrEqual(1);
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-sidebar', 'expanded');
});

test('titlebar.title-truncates: a long title truncates on one line and never pushes the actions out', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto(APP);
  const title = page.locator('.ws-titlebar__title');
  await title.evaluate((el) => (el.textContent = 'A very long conversation title '.repeat(12)));
  const t = await box(title);
  const actions = await box(page.locator('.ws-titlebar__actions'));
  const bar = await box(page.locator('.ws-titlebar'));
  expect(t.height).toBeLessThan(bar.height);
  expect(await title.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(actions.right).toBeLessThanOrEqual(900);
  expect(t.right).toBeLessThanOrEqual(actions.x);
});
