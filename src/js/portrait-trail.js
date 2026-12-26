import { required } from './dom.js';

const TRAIL_WIDTH = 192;   // trail mask resolution; the noise hides the low res
const TRAIL_FADE = 0.045;  // alpha erased per frame (~1.5 s trail life at 60 fps)
const BRUSH_PX = 90;       // brush radius in CSS px

/** @typedef {{ x: number, y: number }} Point in parts of the portrait's width and height */

/**
 * One soft stroke from `from` to `to`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} from
 * @param {Point} to
 * @param {number} radius
 */
function paintStroke(ctx, from, to, radius) {
  const { width: w, height: h } = ctx.canvas;
  // stamp along the segment so fast moves leave a continuous stroke
  const stamps = Math.max(1, Math.ceil(Math.hypot((to.x - from.x) * w, (to.y - from.y) * h) / (radius * 0.35)));
  for (let i = 1; i <= stamps; i++) {
    const x = (from.x + ((to.x - from.x) * i) / stamps) * w;
    const y = (from.y + ((to.y - from.y) * i) / stamps) * h;
    const brush = ctx.createRadialGradient(x, y, 0, x, y, radius);
    brush.addColorStop(0, 'rgba(255,255,255,0.35)');
    brush.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = brush;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

/**
 * The fading mask that the pointer paints over the portrait.
 * @param {HTMLCanvasElement} portrait
 * @param {HTMLImageElement} photo
 */
export function createTrail(portrait, photo) {
  const canvas = document.createElement('canvas');
  canvas.width = TRAIL_WIDTH;
  canvas.height = Math.round((TRAIL_WIDTH * photo.naturalHeight) / photo.naturalWidth);
  const context = canvas.getContext('2d');

  let rect = portrait.getBoundingClientRect();
  /** @type {Point | null} */
  let pointer = null;
  /** @type {Point | null} */
  let lastPointer = null;

  const measure = () => { rect = portrait.getBoundingClientRect(); };
  /** The next stroke starts on its own instead of joining the last one. */
  const lift = () => { lastPointer = null; };

  return {
    canvas,
    measure,
    lift,
    /**
     * Takes the pointer's newest position; false when it's not over the portrait.
     * @param {PointerEvent} e
     */
    follow(e) {
      measure();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      if (x < -0.1 || x > 1.1 || y < -0.1 || y > 1.1) { lift(); return false; }
      pointer = { x, y };
      return true;
    },
    /** Fades the mask by one frame and adds the newest stroke; false when the pointer didn't move. */
    paint() {
      const ctx = required(context, '2D canvas');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${TRAIL_FADE})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!pointer) return false;
      ctx.globalCompositeOperation = 'lighter';
      paintStroke(ctx, lastPointer || pointer, pointer, (BRUSH_PX / rect.width) * canvas.width);
      lastPointer = pointer;
      pointer = null;
      return true;
    },
  };
}
