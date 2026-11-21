// Shared helpers for the invariant tests.

export const APP = '/patterns/shell/examples/app.html';

/** Wait until init() has run (the example exposes its controllers on window.woodside). */
export async function ready(page, global = 'woodside') {
  await page.waitForFunction((g) => !!window[g], global);
}

/** Read a token as a number (px or ms). */
export const token = (page, name) =>
  page.evaluate((n) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--ws-${n}`)), name);

export const box = (locator) => locator.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
});

/** Sample a function in the page on every animation frame for `ms` milliseconds. */
export function sampleFrames(page, fnSource, ms) {
  return page.evaluate(
    ({ src, ms }) =>
      new Promise((resolve) => {
        const fn = new Function(`return (${src})()`);
        const samples = [];
        const start = performance.now();
        const tick = () => {
          samples.push(fn());
          if (performance.now() - start < ms) requestAnimationFrame(tick);
          else resolve(samples);
        };
        requestAnimationFrame(tick);
      }),
    { src: fnSource, ms },
  );
}

export const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
