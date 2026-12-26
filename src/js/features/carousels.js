import { reducedMotion, required } from '../dom.js';
import { wrapIndex } from '../lib.js';

/** Crossfading photo carousel: 4.5 s autoplay, paused on hover/focus, off for reduced motion. */
export function initCarousels() {
  document.querySelectorAll('[data-carousel]').forEach((root) => {
    const slides = [...root.querySelectorAll(':scope > img')];
    if (slides.length <= 1) { root.querySelector('.carousel-ui')?.remove(); return; }
    const dotsWrap = required(root.querySelector('.carousel-dots'), '.carousel-dots');
    let index = 0;
    let paused = false;
    let timer = 0;

    const schedule = () => {
      clearTimeout(timer);
      if (!paused && !reducedMotion()) timer = setTimeout(() => go(wrapIndex(index, 1, slides.length)), 4500);
    };
    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Photo ${i + 1} of ${slides.length}`);
      dot.addEventListener('click', () => go(i));
      dotsWrap.append(dot);
      return dot;
    });
    /** @param {number} i */
    function go(i) {
      index = i;
      slides.forEach((s, n) => { s.classList.toggle('is-current', n === i); s.setAttribute('aria-hidden', String(n !== i)); });
      dots.forEach((d, n) => { d.classList.toggle('is-current', n === i); d.setAttribute('aria-current', String(n === i)); });
      schedule();
    }

    /** @type {NodeListOf<HTMLElement>} */
    const arrows = root.querySelectorAll('[data-step]');
    arrows.forEach((btn) => btn.addEventListener('click', () => go(wrapIndex(index, Number(btn.dataset.step), slides.length))));
    /** @param {boolean} value */
    const pause = (value) => () => { paused = value; schedule(); };
    root.addEventListener('mouseenter', pause(true));
    root.addEventListener('mouseleave', pause(false));
    root.addEventListener('focusin', pause(true));
    root.addEventListener('focusout', pause(false));
    go(0);
  });
}
