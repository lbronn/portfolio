/** Overscroll colour: paper while in the top half of the page, ink in the bottom half (see html.is-past-middle in base.css). */
export function initOverscrollTint() {
  const root = document.documentElement;
  const update = () => root.classList.toggle('is-past-middle', window.scrollY > (root.scrollHeight - window.innerHeight) / 2);
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}
