import { test, expect } from '@playwright/test';
import { APP, ready, box, token, sampleFrames } from './helpers.js';

const html = (page) => page.locator('html');

test('sidebar.state-on-root: collapsing sets data-sidebar on the root element and aria-expanded on the toggle', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  const toggle = page.locator('[data-ws-sidebar-toggle]');
  await expect(html(page)).toHaveAttribute('data-sidebar', 'expanded');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.click();
  await expect(html(page)).toHaveAttribute('data-sidebar', 'collapsed');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await page.waitForTimeout(500);
  expect((await box(page.locator('.ws-sidebar'))).width).toBe(0);
});

test('sidebar.persists: the collapsed state survives a reload and applies before first paint', async ({ page, context }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  await page.locator('[data-ws-sidebar-toggle]').click();
  const cookie = (await context.cookies()).find((c) => c.name === 'woodside_sidebar');
  expect(cookie.value).toBe('collapsed');

  // Record the sidebar's width on the very first frames after reload: it must already be 0.
  await page.addInitScript(() => {
    window.__widths = [];
    const tick = () => {
      const el = document.querySelector('.ws-sidebar');
      if (el) window.__widths.push(el.getBoundingClientRect().width);
      if (window.__widths.length < 20) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => window.__widths.length >= 20);
  expect(await page.evaluate(() => window.__widths)).toEqual(Array(20).fill(0));
  await expect(html(page)).toHaveAttribute('data-sidebar', 'collapsed');
});

test('sidebar.no-reflow: contents keep their width while the sidebar animates', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  const width = await token(page, 'size-sidebar');
  const measure = `() => {
    const inner = document.querySelector('.ws-sidebar__inner').getBoundingClientRect().width;
    const link = document.querySelector('.ws-sidebar__link').getBoundingClientRect().height;
    const outer = document.querySelector('.ws-sidebar').getBoundingClientRect().width;
    return { inner, link, outer };
  }`;
  await page.locator('[data-ws-sidebar-toggle]').click();
  const samples = await sampleFrames(page, measure, 500);
  for (const s of samples) expect(s.inner).toBe(width);
  expect(new Set(samples.map((s) => s.link)).size).toBe(1);
  expect(samples.some((s) => s.outer > 0 && s.outer < width)).toBe(true);
});

test('sidebar.collapsed-unreachable: a collapsed sidebar takes no focus and is hidden from assistive tech', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  await page.locator('[data-ws-sidebar-toggle]').click();
  await page.waitForTimeout(500);
  await expect(page.locator('.ws-sidebar')).toBeHidden();
  const link = page.locator('.ws-sidebar__link').first();
  await link.focus();
  await expect(link).not.toBeFocused();
});

test('sidebar.overlay-narrow: below 768 px the sidebar opens as an overlay that does not move the page', async ({ page, context }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto(APP);
  await ready(page);
  const pageBox = await box(page.locator('.ws-page'));
  const sidebar = page.locator('.ws-sidebar');
  await expect(sidebar).toBeHidden();

  const toggle = page.locator('[data-ws-sidebar-toggle]');
  await toggle.click();
  await expect(html(page)).toHaveAttribute('data-sidebar-overlay', 'open');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(sidebar).toBeVisible();
  expect(await box(page.locator('.ws-page'))).toEqual(pageBox);
  // Focus moved into the overlay; the persisted desktop preference is untouched.
  expect(await sidebar.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  expect((await context.cookies()).find((c) => c.name === 'woodside_sidebar')).toBeUndefined();

  await page.keyboard.press('Escape');
  await expect(html(page)).not.toHaveAttribute('data-sidebar-overlay', 'open');
  await expect(toggle).toBeFocused();
  await page.waitForTimeout(400);
  await expect(sidebar).toBeHidden();

  // The scrim closes it too.
  await toggle.click();
  await page.mouse.click(580, 400);
  await expect(html(page)).not.toHaveAttribute('data-sidebar-overlay', 'open');
});

test('sidebar.overlay-closes-on-navigate: following a link in the overlay closes it', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto(APP);
  await ready(page);
  await page.locator('[data-ws-sidebar-toggle]').click();
  await page.locator('.ws-sidebar__link', { hasText: 'Sourdough' }).click();
  await expect(html(page)).not.toHaveAttribute('data-sidebar-overlay', 'open');
});
