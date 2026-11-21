import { test, expect } from '@playwright/test';
import { APP, ready, box, token } from './helpers.js';

test('shell.full-height: the shell fills the viewport exactly', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  const shell = await box(page.locator('.ws-shell'));
  expect(shell).toMatchObject({ x: 0, y: 0, width: 1200, height: 700 });
});

test('shell.only-main-scrolls: the document never scrolls; the main area does', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto(APP);
  await ready(page);
  const main = page.locator('.ws-page__main');
  const m = await main.evaluate((el) => ({ scrollable: el.scrollHeight > el.clientHeight }));
  expect(m.scrollable).toBe(true);

  await main.hover();
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(200);
  expect(await main.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  const doc = await page.evaluate(() => ({
    scrollY: window.scrollY,
    overflow: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(doc.scrollY).toBe(0);
  expect(doc.overflow).toBeLessThanOrEqual(0);
});

test('shell.footer-pinned: the footer stays at the bottom of the viewport while main scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto(APP);
  await ready(page);
  const footer = page.locator('.ws-page__footer');
  const before = await box(footer);
  expect(Math.round(before.bottom)).toBe(600 - (await token(page, 'size-panel-inset')));
  await page.locator('.ws-page__main').evaluate((el) => (el.scrollTop = el.scrollHeight));
  const after = await box(footer);
  expect(after.y).toBe(before.y);
});

test('shell.regions: title bar on top; rail, sidebar and page side by side below it', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  const [title, rail, sidebar, main] = await Promise.all(
    ['.ws-titlebar', '.ws-rail', '.ws-sidebar', '.ws-page'].map((s) => box(page.locator(s))),
  );
  expect(title.y).toBe(0);
  for (const r of [rail, sidebar, main]) expect(r.y).toBe(title.bottom);
  expect(rail.x).toBe(0);
  expect(sidebar.x).toBe(rail.right);
  expect(main.x).toBe(sidebar.right);
  // The panel (sidebar + page) is inset from the right and bottom edges; the frame shows there.
  const inset = await token(page, 'size-panel-inset');
  expect(main.right).toBe(1200 - inset);
  expect(main.bottom).toBe(700 - inset);
  expect(rail.bottom).toBe(700);
  expect(title.right).toBe(1200);
});

test('shell.frame-one-surface: title bar and rail are one frame, with no line between them', async ({ page }) => {
  await page.goto(APP);
  const style = (sel) => page.locator(sel).evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, shadow: s.boxShadow, border: s.borderBottomWidth + ' ' + s.borderRightWidth };
  });
  const [title, rail] = await Promise.all([style('.ws-titlebar'), style('.ws-rail')]);
  expect(title.bg).toBe(rail.bg);
  for (const s of [title, rail]) {
    expect(s.shadow).toBe('none');
    expect(s.border).toBe('0px 0px');
  }
});

test('shell.panel-corners: sidebar and page sit in one panel, rounded at all four corners, that stays put as the sidebar collapses', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto(APP);
  await ready(page);
  const panel = () => page.locator('.ws-shell').evaluate((el) => {
    const a = getComputedStyle(el, '::after');
    return {
      place: [a.gridColumnStart, a.gridColumnEnd, a.gridRowStart],
      radii: [a.borderTopLeftRadius, a.borderTopRightRadius, a.borderBottomRightRadius, a.borderBottomLeftRadius],
      radius: getComputedStyle(el).getPropertyValue('--ws-radius-panel').trim(),
    };
  });
  const expanded = await panel();
  expect(parseFloat(expanded.radius)).toBeGreaterThan(0);
  expect(expanded.place).toEqual(['2', '4', '2']);
  expect(expanded.radii).toEqual(Array(4).fill(expanded.radius));
  // The panel's box: from the rail's edge to the inset, below the title bar.
  const inset = await token(page, 'size-panel-inset');
  const rail = await box(page.locator('.ws-rail'));
  const title = await box(page.locator('.ws-titlebar'));
  const edges = async () => {
    const [s, p] = await Promise.all([box(page.locator('.ws-sidebar')), box(page.locator('.ws-page'))]);
    return { left: Math.min(s.x, p.x), top: Math.min(s.y, p.y), right: p.right, bottom: p.bottom };
  };
  expect(await edges()).toEqual({ left: rail.right, top: title.bottom, right: 1200 - inset, bottom: 700 - inset });
  await page.locator('[data-ws-sidebar-toggle]').click();
  await page.waitForTimeout(500);
  expect(await panel()).toEqual(expanded);
  expect(await edges()).toEqual({ left: rail.right, top: title.bottom, right: 1200 - inset, bottom: 700 - inset });
});

test('shell.page-transitions: navigating keeps the frame still and moves the current markers, unless motion is reduced', async ({ page }) => {
  await page.goto(APP);
  const names = await page.evaluate(() => ({
    titlebar: getComputedStyle(document.querySelector('.ws-titlebar')).viewTransitionName,
    rail: getComputedStyle(document.querySelector('.ws-rail')).viewTransitionName,
    sidebar: getComputedStyle(document.querySelector('.ws-sidebar')).viewTransitionName,
    railCurrent: getComputedStyle(document.querySelector('.ws-rail__app[aria-current]')).viewTransitionName,
    linkCurrent: getComputedStyle(document.querySelector('.ws-sidebar__link[aria-current]')).viewTransitionName,
    other: getComputedStyle(document.querySelector('.ws-rail__app:not([aria-current])')).viewTransitionName,
  }));
  expect(names).toEqual({
    titlebar: 'ws-titlebar', rail: 'ws-rail', sidebar: 'ws-sidebar',
    railCurrent: 'ws-rail-current', linkCurrent: 'ws-sidebar-current', other: 'none',
  });
  // Cross-document transitions are on, and switched off under reduced motion.
  const rules = await page.evaluate(() => {
    const found = [];
    const walk = (list, media) => {
      for (const r of list) {
        if (r.constructor.name === 'CSSViewTransitionRule') found.push({ media, navigation: r.navigation });
        else if (r.cssRules) walk(r.cssRules, r.media?.mediaText ?? media);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules, null);
    return found;
  });
  expect(rules).toContainEqual({ media: null, navigation: 'auto' });
  expect(rules).toContainEqual({ media: '(prefers-reduced-motion: reduce)', navigation: 'none' });
});
