// Hero portrait "burn" reveal: one fullscreen quad, two textures, an fbm-noise threshold and a cursor-trail mask.
// Raw WebGL1 on purpose: the whole effect is one fragment shader, so three.js (~530 KB) would buy nothing.
import { createLoop } from './portrait-loop.js';
import { createBurnProgram, createScene } from './portrait-scene.js';
import { createTrail } from './portrait-trail.js';

const IDLE_FRAMES = 150;   // keep rendering after the last pointer move so the trail can fade out
const BURN_SECONDS = 1.3;  // duration of a full photo <-> 3D model burn

/**
 * @typedef {'photo' | 'alt'} Layer
 * @typedef {{ show(layer: Layer): void }} PortraitReveal
 */

/** @type {(goal: number, progress: number, seconds: number) => number} */
const burnTowards = (goal, progress, seconds) => {
  const step = seconds / BURN_SECONDS;
  return goal > progress ? Math.min(goal, progress + step) : Math.max(goal, progress - step);
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLImageElement} photo
 * @param {HTMLImageElement} alt
 * @param {{ reducedMotion?: boolean, glow?: string, photoOffset?: number[], onLost?: () => void }} [options]
 * @returns {PortraitReveal}
 */
export function mountPortraitReveal(canvas, photo, alt, { reducedMotion = false, glow = '#29a3ff', photoOffset = [0, 0], onLost } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL unavailable');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const program = createBurnProgram(gl);
  const trail = createTrail(canvas, photo);
  const scene = createScene(gl, program, { photo, alt, trail: trail.canvas, glow, photoOffset });

  let progress = reducedMotion ? 1 : 0;
  let goal = 1;
  let idle = 0;

  const loop = createLoop((seconds) => {
    const animating = progress !== goal;
    if (animating) progress = burnTowards(goal, progress, seconds);
    const moved = trail.paint();
    scene.uploadTrail();
    scene.draw(progress);
    idle = moved ? IDLE_FRAMES : idle - 1;
    if (animating || idle > 0) return true;
    trail.lift();
    return false;
  });

  const resize = () => {
    if (loop.hasEnded()) return; // no GL calls against a dead context
    trail.measure();
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    scene.draw(progress); // resizing clears the drawing buffer
    loop.wake();
  };

  window.addEventListener('pointermove', (e) => { if (!reducedMotion && trail.follow(e)) loop.wake(); }, { passive: true });
  loop.sleepWhenUnseen(canvas);
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    loop.end(); // the hero has gone static, so pointer/observer events must not restart the loop
    onLost?.();
  });

  resize();
  return {
    show(layer) {
      goal = layer === 'alt' ? 0 : 1;
      if (reducedMotion) { progress = goal; scene.draw(progress); }
      loop.wake();
    },
  };
}
