/**
 * Calls `step` once per frame with the seconds since the last one, until it returns false. It sleeps while the canvas
 * is off screen or the tab is hidden, and `wake` starts it again.
 * @param {(seconds: number) => boolean} step
 */
export function createLoop(step) {
  let raf = 0;
  let running = false;
  let onScreen = true;
  let lastTime = performance.now();
  let ended = false;

  /** @param {number} now */
  const frame = (now) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (step(dt)) raf = requestAnimationFrame(frame);
    else running = false;
  };
  const wake = () => {
    if (ended || running || !onScreen || document.hidden) return;
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const sleep = () => { cancelAnimationFrame(raf); running = false; };

  return {
    wake,
    hasEnded: () => ended,
    /** For good: nothing wakes it after this. */
    end() {
      ended = true;
      sleep();
    },
    /** @param {HTMLCanvasElement} canvas */
    sleepWhenUnseen(canvas) {
      document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
      new IntersectionObserver(([entry]) => {
        onScreen = Boolean(entry?.isIntersecting);
        onScreen ? wake() : sleep();
      }).observe(canvas);
    },
  };
}
