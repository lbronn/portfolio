import { required } from '../dom.js';
import { clampIndex } from '../lib.js';

/** Gallery lightbox on a native <dialog>: Esc, focus trap and focus return come from the platform. */
export function initLightbox() {
  /** @type {HTMLDialogElement | null} */
  const dialog = document.querySelector('dialog.lightbox');
  /** @type {NodeListOf<HTMLElement>} */
  const items = document.querySelectorAll('[data-lightbox-src]');
  if (!dialog || !items.length) return;
  const img = new Image();
  dialog.append(img);
  /** @type {HTMLButtonElement} */
  const prev = required(dialog.querySelector('.lb-prev'), '.lb-prev');
  /** @type {HTMLButtonElement} */
  const next = required(dialog.querySelector('.lb-next'), '.lb-next');
  /** @type {HTMLButtonElement} */
  const close = required(dialog.querySelector('.lb-close'), '.lb-close');
  let index = 0;

  /** @param {number} i */
  const show = (i) => {
    index = i;
    const { lightboxSrc, lightboxAlt } = required(items[i], `photo ${i + 1}`).dataset;
    img.src = required(lightboxSrc, 'data-lightbox-src');
    img.alt = lightboxAlt || '';
    img.style.animation = 'none';
    void img.offsetWidth; // restart the pop animation for each photo
    img.style.animation = '';
    prev.hidden = i === 0;
    next.hidden = i === items.length - 1;
    // hiding the focused button would drop focus to <body>, outside the dialog
    if ((prev.hidden && document.activeElement === prev) || (next.hidden && document.activeElement === next)) close.focus();
  };
  /** @param {number} delta */
  const step = (delta) => show(clampIndex(index, delta, items.length));

  items.forEach((item, i) => item.addEventListener('click', () => { show(i); dialog.showModal(); }));
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // click on the dark area
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
}
