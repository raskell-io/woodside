import { test, expect } from '@playwright/test';
import { ready, mod } from './helpers.js';

const LOCAL = '/patterns/command-palette/examples/local.html';
const SERVER = '/patterns/command-palette/examples/server.html';

const open = async (page) => {
  await page.keyboard.press(`${mod}+k`);
  await expect(page.locator('.ws-palette')).toHaveAttribute('open', '');
  await expect(page.locator('[role="option"]').first()).toBeVisible();
};
const selectedLabel = (page) => page.locator('[role="option"][aria-selected="true"]').innerText();

test('command-palette.hotkey-toggles: Cmd/Ctrl+K opens the palette and closes it again', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  await page.keyboard.press(`${mod}+k`);
  await expect(page.locator('.ws-palette')).not.toHaveAttribute('open', '');
  // Both modifiers work on every platform.
  await page.keyboard.press('Control+k');
  await expect(page.locator('.ws-palette')).toHaveAttribute('open', '');
});

test('command-palette.focus-on-open: the search field has focus when the palette opens', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await page.getByRole('button', { name: 'Open palette' }).click();
  await expect(page.getByRole('combobox')).toBeFocused();
});

test('command-palette.arrow-selection: arrows move aria-selected and aria-activedescendant, wrapping at the ends', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  const input = page.getByRole('combobox');
  const options = page.locator('[role="option"]');
  const count = await options.count();
  const activeIs = async (i) => {
    const id = await options.nth(i).getAttribute('id');
    await expect(input).toHaveAttribute('aria-activedescendant', id);
    await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(1);
    await expect(options.nth(i)).toHaveAttribute('aria-selected', 'true');
  };
  await activeIs(0);
  await page.keyboard.press('ArrowDown');
  await activeIs(1);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await activeIs(count - 1);
  await page.keyboard.press('ArrowDown');
  await activeIs(0);
});

test('command-palette.selection-visible: arrowing past the fold scrolls the selected entry into view', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  for (let i = 0; i < 18; i++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('[role="option"][aria-selected="true"]')).toBeInViewport({ ratio: 1 });
  expect(await page.locator('.ws-palette__list').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('command-palette.enter-activates: Enter opens the selected entry and closes the palette', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  await page.keyboard.type('theme dark');
  await expect(page.locator('[role="option"]')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('#last')).toHaveText('Dark theme');
  await expect(page.locator('.ws-palette')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => window.lastSelected)).toBe('theme-dark');
});

test('command-palette.hover-selects-without-scroll: hovering selects an entry and never scrolls the list', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  const list = page.locator('.ws-palette__list');
  const last = page.locator('[role="option"]').nth(9);
  // Partly visible entry at the bottom edge: hovering it must not scroll it fully into view.
  await list.evaluate((el) => (el.scrollTop = 0));
  const target = (await last.isVisible()) ? last : page.locator('[role="option"]').nth(3);
  const b = await target.boundingBox();
  const listBox = await list.boundingBox();
  const y = Math.min(b.y + 4, listBox.y + listBox.height - 2);
  await page.mouse.move(b.x + 20, y);
  await page.mouse.move(b.x + 24, y);
  await expect(target).toHaveAttribute('aria-selected', 'true');
  expect(await list.evaluate((el) => el.scrollTop)).toBe(0);
});

test('command-palette.query-resets-selection: a new query selects the first result again', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.type('theme');
  await expect(page.locator('[role="option"]')).toHaveCount(3);
  expect(await selectedLabel(page)).toBe('Theme: light');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.type(':');
  expect(await selectedLabel(page)).toBe('Theme: light');
});

test('command-palette.escape-restores-focus: Escape closes the palette and focus returns where it was', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  const opener = page.getByRole('button', { name: 'Open palette' });
  await opener.click();
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ws-palette')).not.toHaveAttribute('open', '');
  await expect(opener).toBeFocused();
});

test('command-palette.empty-state: no results shows the empty message', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  await page.keyboard.type('zzzz');
  await expect(page.locator('.ws-palette__empty')).toBeVisible();
  await expect(page.getByRole('combobox')).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Enter'); // nothing to activate, nothing breaks
  await expect(page.locator('.ws-palette')).toHaveAttribute('open', '');
});

test('command-palette.server-results: server-rendered results get the same selection, reset on every update', async ({ page }) => {
  await page.goto(SERVER);
  await ready(page, 'palette');
  await page.keyboard.press(`${mod}+k`);
  const queries = [];
  await page.exposeFunction('recordQuery', (q) => queries.push(q));
  await page.evaluate(() => document.getElementById('palette').addEventListener('woodside:palette-query', (e) => window.recordQuery(e.detail.query)));
  await expect(page.locator('[role="option"]')).toHaveCount(9);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await selectedLabel(page)).toBe('Sizing a rainwater cistern');

  await page.keyboard.type('oak');
  await expect(page.locator('[role="option"]')).toHaveCount(1);
  expect(await selectedLabel(page)).toBe('Coast live oak or valley oak for the yard');
  expect(queries.at(-1)).toBe('oak');

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#r0$/);
  await expect(page.locator('.ws-palette')).not.toHaveAttribute('open', '');
});

test('command-palette.highlight-follows-selection: one highlight glides to the selected entry and covers it exactly', async ({ page }) => {
  await page.goto(LOCAL);
  await ready(page, 'palette');
  await open(page);
  const highlight = page.locator('.ws-palette__highlight');
  await expect(highlight).toHaveCount(1);
  const aligned = async () => {
    const [h, o] = await Promise.all([highlight.boundingBox(), page.locator('[role="option"][aria-selected="true"]').boundingBox()]);
    return ['x', 'y', 'width', 'height'].every((k) => Math.abs(h[k] - o[k]) < 1);
  };
  await expect.poll(aligned).toBe(true);

  // Moving the selection animates: right after the key press the highlight is still on its way.
  const start = (await highlight.boundingBox()).y;
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const midway = (await highlight.boundingBox()).y;
  await expect.poll(aligned).toBe(true);
  const end = (await highlight.boundingBox()).y;
  expect(end).toBeGreaterThan(start);
  expect(midway).toBeLessThan(end);

  // A new result set puts it on the first entry, and it survives the listbox being re-rendered.
  await page.keyboard.type('theme');
  await expect(highlight).toHaveCount(1);
  await expect.poll(aligned).toBe(true);
});
