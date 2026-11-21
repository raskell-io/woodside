import { test, expect } from '@playwright/test';
import { APP, ready, token } from './helpers.js';

const visibleApps = (page) =>
  page.locator('.ws-rail__apps > [data-ws-app]:not([hidden])').evaluateAll((els) => els.map((e) => e.dataset.wsApp));

test('rail.single-active: exactly one app is current, and its indicator is grown', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  const current = page.locator('.ws-rail__app[aria-current]');
  await expect(current).toHaveCount(1);

  await page.evaluate(() => window.woodside.rail[0].setActive('docs'));
  await expect(current).toHaveCount(1);
  await expect(page.locator('[data-ws-app="docs"] .ws-rail__app')).toHaveAttribute('aria-current', 'page');
  await page.waitForTimeout(450);
  const scale = (sel) => page.locator(sel).evaluate((el) => getComputedStyle(el, '::before').transform);
  expect(await scale('[data-ws-app="docs"] .ws-rail__app')).toBe('matrix(1, 0, 0, 1, 0, 0)');
  expect(await scale('[data-ws-app="chat"] .ws-rail__app')).toBe('matrix(1, 0, 0, 0, 0, 0)');
});

test('rail.indicator-springs: the indicator grows with the spring easing', async ({ page }) => {
  await page.goto(APP);
  const timing = await page.locator('.ws-rail__app').first().evaluate((el) => getComputedStyle(el, '::before').transitionTimingFunction);
  expect(timing).toContain('cubic-bezier(0.34, 1.4, 0.64, 1)');
});

test('rail.tooltip-delay: a tooltip appears beside the icon after a short delay, on hover and on focus', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  const app = page.locator('[data-ws-app="projects"] .ws-rail__app');
  const tip = () => app.evaluate((el) => {
    const s = getComputedStyle(el, '::after');
    return { opacity: parseFloat(s.opacity), visibility: s.visibility, content: s.content };
  });
  expect((await tip()).content).toBe('"Projects"');
  // The delay is the one the browser applies on hover: read it, rather than racing a timer.
  const delays = () => app.evaluate((el) => getComputedStyle(el, '::after').transitionDelay.split(', ').map((d) => parseFloat(d) * (d.endsWith('ms') ? 1 : 1000)));
  expect((await delays())[0]).toBe(0); // at rest: hiding starts at once
  await app.hover();
  const tipDelay = await token(page, 'motion-duration-tooltip-delay');
  expect(tipDelay).toBeGreaterThanOrEqual(80);
  expect(await delays()).toEqual(Array((await delays()).length).fill(tipDelay)); // showing waits
  await expect.poll(tip).toMatchObject({ opacity: 1, visibility: 'visible' });

  // Beside the icon: the tip's left edge is right of the rail.
  const left = await app.evaluate((el) => el.getBoundingClientRect().right + parseFloat(getComputedStyle(el, '::after').left) - el.getBoundingClientRect().width);
  expect(left).toBeGreaterThan(0);

  await page.mouse.move(600, 400);
  await expect.poll(async () => (await tip()).opacity).toBe(0);

  await page.locator('[data-ws-app="chat"] .ws-rail__app').focus();
  await page.keyboard.press('ArrowDown');
  await expect(app).toBeFocused();
  await expect.poll(async () => (await tip()).opacity).toBe(1);
});

test('rail.pinned-persist: pinned apps and their order persist across reloads, in storage and a cookie', async ({ page, context }) => {
  await page.goto(APP);
  await ready(page);
  expect(await visibleApps(page)).toEqual(['chat', 'projects', 'docs', 'tasks']);
  await page.evaluate(() => window.woodside.rail[0].setPinned(['notes', 'chat', 'tasks']));
  expect(await visibleApps(page)).toEqual(['notes', 'chat', 'tasks']);

  const cookie = (await context.cookies()).find((c) => c.name === 'woodside_rail');
  expect(decodeURIComponent(cookie.value)).toBe('notes,chat,tasks');

  await page.reload();
  await ready(page);
  expect(await visibleApps(page)).toEqual(['notes', 'chat', 'tasks']);

  await page.evaluate(() => window.woodside.rail[0].resetPinned());
  expect(await visibleApps(page)).toEqual(['chat', 'projects', 'docs', 'tasks']);
  expect((await context.cookies()).find((c) => c.name === 'woodside_rail')).toBeUndefined();
});

test('rail.badge-spoken: a badge shows the count and is part of the app’s accessible name', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  await page.evaluate(() => window.woodside.rail[0].setBadge('docs', 7));
  const docs = page.locator('[data-ws-app="docs"] .ws-rail__app');
  await expect(docs.locator('.ws-rail__badge')).toBeVisible();
  await expect(docs).toHaveAccessibleName(/^Docs\s*, 7 new$/);
  await page.evaluate(() => window.woodside.rail[0].setBadge('docs', 0));
  await expect(docs.locator('.ws-rail__badge')).toHaveCount(0);
  await expect(docs).toHaveAccessibleName('Docs');
});

test('rail.arrow-keys: arrow keys move focus through the rail’s controls', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  await page.locator('[data-ws-app="chat"] .ws-rail__app').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-ws-app="projects"] .ws-rail__app')).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('button', { name: 'Profile' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-ws-app="chat"] .ws-rail__app')).toBeFocused();
});
