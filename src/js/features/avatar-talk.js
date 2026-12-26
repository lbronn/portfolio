import { reducedMotion, required } from '../dom.js';

/** The Off the clock avatar talks (CSS .is-talking) the first time it's on screen, then every 10 s. */
export function initAvatarTalk() {
  /** @type {HTMLElement | null} */
  const head = document.querySelector('.avatar-head');
  if (!head || reducedMotion() || !('IntersectionObserver' in window)) return;
  const talk = () => {
    head.classList.remove('is-talking');
    void head.offsetWidth; // restart the animation
    head.classList.add('is-talking');
  };
  const io = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return;
    io.disconnect();
    talk();
    setInterval(talk, 10000);
  }, { threshold: 0.6 });
  io.observe(required(head.parentElement, 'the box around .avatar-head'));
}
