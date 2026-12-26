import { reducedMotion, required } from '../dom.js';

/** @import { Layer, PortraitReveal } from '../portrait-reveal.js' */

/**
 * Loads its own copy of the picture the browser chose for `img`, ready to draw.
 * @param {HTMLImageElement | null} img
 */
async function decoded(img) {
  const { currentSrc, src } = required(img, 'a photo in .hero-portrait');
  const copy = new Image();
  copy.src = currentSrc || src;
  await copy.decode();
  return copy;
}

/** Portrait switch. Modes: intro (alt visible, waiting) -> webgl | static (CSS crossfade fallback). */
export function initHero() {
  /** @type {HTMLElement | null} */
  const portrait = document.querySelector('.hero-portrait');
  if (!portrait) return;
  const btn = required(document.querySelector('.hero-switch'), '.hero-switch');
  const title = btn.querySelector('.hero-switch-title');
  let mode = 'intro';
  /** @type {Layer} */
  let layer = 'photo';
  /** @type {PortraitReveal | null} */
  let reveal = null; // set once the WebGL boot succeeds

  /** @param {'webgl' | 'static'} next */
  const setMode = (next) => {
    portrait.classList.replace(`is-${mode}`, `is-${next}`);
    mode = next;
  };
  if (reducedMotion()) setMode('static');

  btn.addEventListener('click', () => {
    layer = layer === 'photo' ? 'alt' : 'photo';
    portrait.dataset.layer = layer;
    btn.setAttribute('aria-pressed', String(layer === 'alt'));
    required(title, '.hero-switch-title').textContent = layer === 'photo' ? 'Show 3D model' : 'Show photo';
    reveal?.show(layer);
    if (mode === 'intro' && !reveal) setMode('static');
  });

  /** @type {HTMLImageElement | null} */
  const altImg = portrait.querySelector('.layer-alt');
  /** @type {HTMLImageElement | null} */
  const photoImg = portrait.querySelector('.layer-photo');
  const boot = async () => {
    try {
      const [photo, alt, { mountPortraitReveal }] = await Promise.all([
        decoded(photoImg),
        decoded(altImg),
        import('../portrait-reveal.js'),
        // what portrait-reveal.js imports: asked for now, or the browser only finds out once it has that file
        import('../portrait-loop.js'),
        import('../portrait-scene.js'),
        import('../portrait-trail.js'),
      ]);
      reveal = mountPortraitReveal(required(portrait.querySelector('canvas'), 'the canvas in .hero-portrait'), photo, alt, {
        reducedMotion: reducedMotion(),
        onLost: () => { reveal = null; setMode('static'); },
      });
      reveal.show(layer);
      setMode('webgl');
    } catch (err) {
      console.warn('[hero] WebGL portrait unavailable, using static crossfade:', err);
      setMode('static');
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 800 });
  else setTimeout(boot, 200);
}
