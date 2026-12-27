import { reducedMotion } from '../dom.js';

/**
 * "Show all" on stacked screens ([data-show-all] -> its [data-collapsible] list): only the [data-featured] cards show
 * until it's pressed. The CSS for .is-collapsed lives in the stacked breakpoint, so wide screens always show every card.
 * Without JS nothing is collapsed (the button's markup starts as aria-expanded="true").
 */
export function initShowAll() {
  /** @type {NodeListOf<HTMLElement>} */
  const buttons = document.querySelectorAll('[data-show-all]');
  buttons.forEach((btn) => {
    const list = document.getElementById(btn.dataset.showAll ?? '');
    const label = btn.querySelector('.show-all-label');
    if (!list || !label) return;
    /** @param {boolean} open */
    const set = (open) => {
      list.classList.toggle('is-collapsed', !open);
      list.classList.toggle('is-expanded', open);
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Show less' : 'Show all';
      document.dispatchEvent(new Event('sections:resized'));
    };
    list.classList.add('is-collapsed');
    btn.setAttribute('aria-expanded', 'false');
    label.textContent = 'Show all';
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      set(open);
      // collapsing from far down the list: bring the heading back instead of leaving the visitor in the next section
      const head = btn.closest('.sec-head');
      if (!open && head && head.getBoundingClientRect().top < 0) head.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'instant' : 'smooth' });
    });
  });
}
