// Colour maths for checking token contrast: OKLCH → sRGB, alpha compositing, WCAG 2 contrast.

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** OKLCH (L 0–1, C, H degrees) → gamma-encoded sRGB channels 0–1, clipped to gamut. */
export function oklchToSrgb([L, C, H]) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((c) => clamp01(toGamma(clamp01(c))));
}

/** A DTCG colour value ({ colorSpace: "oklch", components, alpha }) → { rgb, alpha }. */
export function resolveColor(value) {
  if (value.colorSpace !== 'oklch') throw new Error(`unsupported colour space ${value.colorSpace}`);
  return { rgb: oklchToSrgb(value.components), alpha: value.alpha ?? 1 };
}

/** Composite a (possibly translucent) colour over an opaque one, in gamma space as browsers do. */
export function over(top, bottom) {
  const a = top.alpha;
  return { rgb: top.rgb.map((c, i) => c * a + bottom.rgb[i] * (1 - a)), alpha: 1 };
}

export function luminance({ rgb }) {
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio of foreground over background (background must be opaque). */
export function contrast(fg, bg) {
  const top = fg.alpha < 1 ? over(fg, bg) : fg;
  const [hi, lo] = [luminance(top), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
