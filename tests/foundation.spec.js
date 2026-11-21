import { test, expect } from '@playwright/test';
import { APP, ready } from './helpers.js';
import { flatten, loadTokens } from '../scripts/lib/tokens.mjs';
import { checkContrast } from '../scripts/lib/contrast.mjs';

test('foundation.contrast: required colour pairs stay readable in light and dark', async () => {
  const failures = checkContrast(flatten(await loadTokens()));
  expect(failures).toEqual([]);
});

test('foundation.tokens-follow-scheme: dark tokens apply with the system preference and with data-theme', async ({ browser }) => {
  const read = (page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

  const light = await browser.newPage({ colorScheme: 'light' });
  await light.goto(APP);
  const lightBg = await read(light);

  const dark = await browser.newPage({ colorScheme: 'dark' });
  await dark.goto(APP);
  const darkBg = await read(dark);
  expect(darkBg).not.toBe(lightBg);

  // An explicit theme beats the system preference.
  await dark.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  expect(await read(dark)).toBe(lightBg);
  await light.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  expect(await read(light)).toBe(darkBg);
});

test('foundation.focus-keyboard-only: keyboard focus draws a ring, a mouse click does not', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  const share = page.getByRole('button', { name: 'Share' });
  await share.click();
  expect(await share.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(share).toBeFocused();
  const ring = await share.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset };
  });
  expect(ring).toEqual({ style: 'solid', width: '2px', offset: '2px' });
});

test('foundation.reduced-motion: animations and transitions collapse to about 1 ms', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(APP);
  const durations = await page.evaluate(() => {
    const els = [
      document.querySelector('.ws-shell'),
      document.querySelector('.ws-sidebar__inner'),
      document.querySelector('.ws-page__content'),
      document.querySelector('.ws-rail__app'),
    ];
    return els.flatMap((el) => {
      const s = getComputedStyle(el);
      return [...s.transitionDuration.split(','), ...s.animationDuration.split(',')].map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000));
    });
  });
  for (const d of durations) expect(d).toBeLessThanOrEqual(1);
});

test('foundation.pressed-scale: a pressed button scales to 0.97', async ({ page }) => {
  await page.goto(APP);
  await ready(page);
  const share = page.getByRole('button', { name: 'Share' });
  const b = await share.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(250);
  const transform = await share.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.up();
  expect(transform).toMatch(/^matrix\(0\.97, 0, 0, 0\.97/);
});
