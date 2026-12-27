import { reducedMotion } from '../dom.js';

/** Off the clock on stacked screens: one photo at a time; dots under the gallery show which one and jump to any. */
export function initGalleryDots() {
  const gallery = document.querySelector('.gallery');
  if (!gallery) return;
  const items = [...gallery.children];
  if (items.length < 2) return;
  const dots = document.createElement('div');
  dots.className = 'gallery-dots';
  const buttons = items.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show photo ${i + 1} of ${items.length}`);
    b.addEventListener('click', () => {
      const g = gallery.getBoundingClientRect();
      const r = item.getBoundingClientRect();
      gallery.scrollBy({ left: r.left + r.width / 2 - (g.left + g.width / 2), behavior: reducedMotion() ? 'instant' : 'smooth' });
    });
    dots.append(b);
    return b;
  });
  /** @param {number} i */
  const mark = (i) => buttons.forEach((b, n) => { b.classList.toggle('is-current', n === i); b.setAttribute('aria-current', String(n === i)); });
  mark(0);
  gallery.after(dots);
  // the photo over the middle of the gallery is the current one, however it got there
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) mark(items.indexOf(e.target)); }),
    { root: gallery, rootMargin: '0px -49% 0px -49%' });
  items.forEach((item) => io.observe(item));
}
