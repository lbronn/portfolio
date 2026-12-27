import { STACKED, reducedMotion, required } from '../dom.js';

/**
 * @typedef {{ road: Element, stops: Element[], track: HTMLElement, btn: HTMLElement }} Roadmap
 * @typedef {{ finished: boolean, finish: () => void, observers: (IntersectionObserver | ResizeObserver)[] }} Trip
 */

/**
 * Adds `cls` to `el` (restarting its animation if the class was already there) and resolves when that animation ends.
 * The timeout is a safety net for an animation that never runs (e.g. the element is display: none).
 * @param {HTMLElement} el
 * @param {string} cls
 * @returns {Promise<void>}
 */
function playClass(el, cls, timeoutMs = 2500) {
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); el.removeEventListener('animationend', onEnd); resolve(); };
    /** @param {AnimationEvent} e */
    const onEnd = (e) => { if (e.target === el && !e.pseudoElement) done(); };
    const timer = setTimeout(done, timeoutMs);
    el.addEventListener('animationend', onEnd);
    el.classList.remove(cls);
    void el.offsetWidth; // restart
    el.classList.add(cls);
  });
}

/**
 * The end state is the plain layout: him on the current stop, every flag up.
 * @param {Roadmap} roadmap
 * @returns {Trip}
 */
function createTrip({ road, stops, track, btn }) {
  /** @type {Trip} */
  const trip = {
    finished: false,
    finish: () => {
      if (trip.finished) return;
      trip.finished = true;
      trip.observers.forEach((o) => o.disconnect());
      road.classList.remove('hop-ready', 'is-hopping', 'tp-ready');
      stops.forEach((stop) => stop.classList.remove('is-left'));
      road.querySelectorAll('.stop-pad').forEach((pad) => pad.classList.remove('is-on', 'is-departing', 'is-arriving'));
      btn.classList.remove('is-tp-out', 'is-tp-in');
      track.style.removeProperty('--tp-y');
    },
    observers: [],
  };
  return trip;
}

/**
 * @param {Roadmap} roadmap
 * @param {Trip} trip
 */
function hopSideways({ road }, trip) {
  road.classList.add('hop-ready');
  const io = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return;
    io.disconnect();
    road.classList.add('is-hopping');
  }, { threshold: 0.4 });
  io.observe(road);
  trip.observers.push(io);
}

/**
 * @param {Roadmap} roadmap
 * @param {Trip} trip
 */
function teleportDown({ road, stops, track, btn }, trip) {
  const skies = stops.map((stop) => stop.querySelector('.stop-sky')).filter((sky) => sky !== null);
  const pads = stops.map(/** @returns {HTMLElement | null} */ (stop) => stop.querySelector('.stop-pad')).filter((pad) => pad !== null);
  if (skies.length < stops.length || pads.length < stops.length) return; // markup changed: leave him on the current stop
  const last = stops.length - 1;
  let at = 0; // the stop he is on
  let target = 0; // the furthest stop the visitor has reached
  let running = false;
  /** @param {number} i */
  const skyTop = (i) => required(skies[i], `the sky of stop ${i + 1}`).getBoundingClientRect().top;
  /** @param {number} i */
  const padAt = (i) => required(pads[i], `the pad of stop ${i + 1}`);
  const place = () => {
    if (!trip.finished) track.style.setProperty('--tp-y', `${skyTop(at) - skyTop(last)}px`);
  };
  road.classList.add('tp-ready');
  padAt(0).classList.add('is-on');
  place();
  const ro = new ResizeObserver(place); // card heights change with width, fonts and rotation
  ro.observe(road);
  trip.observers.push(ro);

  const run = async () => {
    if (running) return;
    running = true;
    while (at < target && !trip.finished) {
      padAt(at).classList.remove('is-on');
      playClass(padAt(at), 'is-departing');
      await playClass(btn, 'is-tp-out');
      if (trip.finished) return;
      required(stops[at], `stop ${at + 1}`).classList.add('is-left'); // its flag goes up
      at += 1;
      place();
      btn.classList.remove('is-tp-out');
      await Promise.all([playClass(btn, 'is-tp-in'), playClass(padAt(at), 'is-arriving')]);
      if (trip.finished) return;
      btn.classList.remove('is-tp-in');
      padAt(at).classList.add('is-on');
    }
    running = false;
    if (at === last) trip.finish();
  };
  // a stop counts as reached once its whole sky is on screen, or once it has been scrolled past (a fast fling)
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.intersectionRatio >= 0.99 || (!e.isIntersecting && e.boundingClientRect.top < 0)) target = Math.max(target, skies.indexOf(e.target));
    });
    run();
  }, { threshold: [0, 1], rootMargin: '0px 0px -10% 0px' });
  skies.slice(1).forEach((sky) => io.observe(sky));
  trip.observers.push(io);
}

/**
 * Profession roadmap: the figure travels stop 1 -> 2 -> 3 once, and each stop's flag goes up when he has left it.
 * - Desktop (three columns): he hops sideways the first time the road is in view (CSS .hop-ready, .is-hopping).
 * - Stacked (STACKED): he teleports down, one stop each time the next stop's sky has scrolled fully into view
 *   (CSS .tp-ready + the .stop-pad teleport circles); --tp-y lifts him from the current stop's sky to the one he is on.
 * Reduced motion, no IntersectionObserver, or the layout switching mid-way (a rotated tablet): he is simply on the current stop.
 */
export function initRoadmap() {
  const road = document.querySelector('.roadmap');
  if (!road || reducedMotion() || !('IntersectionObserver' in window)) return;
  const stops = [...road.querySelectorAll('.stop')];
  /** @type {HTMLElement | null} */
  const track = road.querySelector('.walker-track');
  /** @type {HTMLElement | null} */
  const btn = road.querySelector('.walker-btn');
  if (!track || !btn || stops.length < 2) return;
  const roadmap = { road, stops, track, btn };
  const stacked = window.matchMedia(STACKED);
  const trip = createTrip(roadmap);
  stacked.addEventListener('change', trip.finish, { once: true });
  if (stacked.matches) teleportDown(roadmap, trip);
  else hopSideways(roadmap, trip);
}
