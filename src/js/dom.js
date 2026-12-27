// What several features share. Everything here needs the page; pure helpers are in lib.js.

/** Phones (both orientations) and portrait screens under 1200px (tablets upright, up to the iPad Pro 13"): sliders and
 * the roadmap are stacked. Keep equal to the stacked query in src/css/home/. */
export const STACKED = '(width <= 1024px), (orientation: portrait) and (width < 1200px)';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * `value`, for markup a feature can't work without: throws when it is missing.
 * @template T
 * @param {T | null | undefined} value
 * @param {string} what
 * @returns {T}
 */
export function required(value, what) {
  if (value === null || value === undefined) throw new TypeError(`Missing on this page: ${what}`);
  return value;
}
