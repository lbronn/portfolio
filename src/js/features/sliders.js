import { STACKED, reducedMotion, required } from '../dom.js';
import { clampIndex, wrapIndex } from '../lib.js';

/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');

/**
 * Sideways card sliders: a scroll-snap track, an "01 / 03" counter and prev/next arrows ([data-slider-nav]).
 * data-slider="loop" (Projects): cards centred, wraps around, opens on the middle card.
 * data-slider="straight" (Achievements): cards start-aligned, stops at either end, opens on the first card.
 */
export function initSliders() {
  /** @type {NodeListOf<HTMLElement>} */
  const tracks = document.querySelectorAll('[data-slider]');
  tracks.forEach(initSlider);
}

/** @param {HTMLElement} track */
function initSlider(track) {
  const loop = track.dataset.slider === 'loop';
  /** @type {HTMLElement[]} */
  const cards = Array.from(track.querySelectorAll(':scope > *'));
  const nav = required(document.querySelector(`[data-slider-nav="${track.id}"]`), `the arrows of #${track.id}`);
  const count = nav.querySelector('.slide-count');
  /** @type {NodeListOf<HTMLElement>} */
  const arrows = nav.querySelectorAll('[data-slide-step]');
  const [prev, next] = arrows;
  const stacked = window.matchMedia(STACKED);
  // Safari can't focus a scroller by itself, so without links or buttons inside, the keyboard can't scroll it
  const needsTabStop = !track.querySelector('a[href], button');
  const setTabStop = () => {
    if (needsTabStop && !stacked.matches) track.tabIndex = 0;
    else track.removeAttribute('tabindex');
  };
  let index = 0;
  /** @param {HTMLElement} card */
  const left = (card) => (loop
    ? card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2
    : card.offsetLeft - (parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0));
  /** @type {(i: number, behavior: ScrollBehavior) => void} */
  const go = (i, behavior) => track.scrollTo({ left: left(required(cards[i], `card ${i + 1} of #${track.id}`)), behavior });
  /** @param {number} i */
  const show = (i) => {
    index = i;
    required(count, '.slide-count').textContent = `${pad(i + 1)} / ${pad(cards.length)}`;
    if (loop) return;
    required(prev, 'the previous arrow').setAttribute('aria-disabled', String(i === 0)); // aria-disabled, not disabled: keeps keyboard focus
    required(next, 'the next arrow').setAttribute('aria-disabled', String(i === cards.length - 1));
  };
  // the card over the middle of the track is the current one, however it got there (arrows, swipe, trackpad)
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) show(cards.findIndex((c) => c === e.target)); }),
    { root: track, rootMargin: '0px -49% 0px -49%' });
  cards.forEach((c) => io.observe(c));
  let moved = false; // the visitor took over: never snap back to the start card
  arrows.forEach((btn) => btn.addEventListener('click', () => {
    moved = true;
    const step = Number(btn.dataset.slideStep);
    const to = loop ? wrapIndex(index, step, cards.length) : clampIndex(index, step, cards.length);
    if (to !== index) go(to, reducedMotion() ? 'instant' : 'smooth');
  }));
  ['pointerdown', 'wheel', 'keydown'].forEach((type) => track.addEventListener(type, () => { moved = true; }, { passive: true }));
  const start = loop ? Math.floor(cards.length / 2) : 0;
  setTabStop();
  show(0);
  go(start, 'instant');
  // web fonts resize the cards after first layout and the browser may re-snap to another card: put the start card back
  document.fonts.ready.then(() => { if (!moved) go(start, 'instant'); });
  // stacked on small screens (no scrolling there): back on a wide screen, open on the start card again
  stacked.addEventListener('change', () => {
    setTabStop();
    if (!stacked.matches && !moved) go(start, 'instant');
  });
}
