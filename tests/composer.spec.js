import { test, expect } from '@playwright/test';
import { ready, token } from './helpers.js';

const URL = '/patterns/composer/examples/basic.html?busy=0';
const field = (page) => page.getByRole('textbox', { name: 'Message' });
const send = (page) => page.getByRole('button', { name: 'Send' });
const sent = (page) => page.evaluate(() => window.sent);

test('composer.grows-then-scrolls: the field grows with its text up to the maximum, then scrolls', async ({ page }) => {
  await page.goto(URL);
  await ready(page, 'composer');
  const max = await token(page, 'size-composer-max');
  const h = () => field(page).evaluate((el) => el.getBoundingClientRect().height);
  const one = await h();
  await field(page).fill('one\ntwo\nthree');
  const three = await h();
  expect(three).toBeGreaterThan(one * 2);
  await field(page).fill(Array.from({ length: 20 }, (_, i) => `line ${i}`).join('\n'));
  expect(await h()).toBe(max);
  expect(await field(page).evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await field(page).fill('');
  expect(await h()).toBe(one);
});

test('composer.enter-sends: Enter sends and clears; Shift+Enter inserts a line', async ({ page }) => {
  await page.goto(URL);
  await ready(page, 'composer');
  await field(page).click();
  await page.keyboard.type('first line');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('second line');
  expect(await sent(page)).toEqual([]);
  await page.keyboard.press('Enter');
  expect(await sent(page)).toEqual(['first line\nsecond line']);
  await expect(field(page)).toHaveValue('');
  await expect(field(page)).toBeFocused();
});

test('composer.ime-enter-ignored: Enter that commits an IME composition does not send', async ({ page }) => {
  await page.goto(URL);
  await ready(page, 'composer');
  await field(page).fill('にほん');
  await field(page).evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }));
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    // Safari reports the committing Enter after compositionend with keyCode 229.
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true }));
  });
  expect(await sent(page)).toEqual([]);
  await field(page).press('Enter');
  expect(await sent(page)).toEqual(['にほん']);
});

test('composer.disabled-blocks-send: nothing is sent while the send button is disabled', async ({ page }) => {
  await page.goto(URL);
  await ready(page, 'composer');
  await expect(send(page)).toBeDisabled();
  await field(page).press('Enter');
  await field(page).fill('   ');
  await field(page).press('Enter');
  expect(await sent(page)).toEqual([]);

  await field(page).fill('hello');
  await expect(send(page)).toBeEnabled();
  await page.evaluate(() => window.composer.setBusy(true));
  await expect(send(page)).toBeDisabled();
  await field(page).press('Enter');
  await page.evaluate(() => document.getElementById('composer').requestSubmit());
  expect(await sent(page)).toEqual([]);
  await expect(field(page)).toHaveValue('hello');

  await page.evaluate(() => window.composer.setBusy(false));
  await send(page).click();
  expect(await sent(page)).toEqual(['hello']);
});
