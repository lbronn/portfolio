import { required } from '../dom.js';

/** Click the figure: his free hand waves (CSS .is-waving) and "I Freelance Too!" shows in a live region for 2 s. */
export function initWalker() {
  /** @type {HTMLElement | null} */
  const btn = document.querySelector('.walker-btn');
  if (!btn) return;
  let timer = 0;
  btn.addEventListener('click', () => {
    btn.classList.remove('is-waving');
    void btn.offsetWidth; // restart the wave on a repeat click
    btn.classList.add('is-waving');
    const bubble = required(btn.querySelector('.walker-bubble'), '.walker-bubble');
    bubble.textContent = 'I Freelance Too!';
    clearTimeout(timer);
    timer = setTimeout(() => { btn.classList.remove('is-waving'); bubble.textContent = ''; }, 2000);
  });
}
