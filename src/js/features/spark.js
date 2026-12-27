import { required } from '../dom.js';
import { sparkPoints } from '../lib.js';

/** <polyline data-spark="1,2,3"> -> points. Bad data hides the sparkline instead of breaking the hero. */
export function initSpark() {
  /** @type {NodeListOf<SVGPolylineElement>} */
  const lines = document.querySelectorAll('polyline[data-spark]');
  lines.forEach((line) => {
    try {
      line.setAttribute('points', sparkPoints(required(line.dataset.spark, 'data-spark').split(',').map(Number)));
    } catch (err) {
      console.warn('[hero] sparkline hidden, bad data-spark:', err instanceof Error ? err.message : err);
      required(line.closest('svg'), 'the <svg> around a sparkline').remove();
    }
  });
}
