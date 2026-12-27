/**
 * Anchor jumps (nav, hero CTA, "Experience") stay native; this only sets each section's scroll-margin so the jump
 * puts the section's middle at the window's middle (taller sections included). The page ends just below the last
 * section, so it gets a min-height that leaves it room to centre, but never more than 10% of the window on top of its
 * own height: on tall screens (a portrait iPad Pro) full centring meant a near-empty screen of padding, so there the
 * jump simply stops at the bottom of the page. The hero (#top) is left alone: it means "the top".
 */
export function initSectionCentering() {
  /** @type {NodeListOf<HTMLElement>} */
  const sections = document.querySelectorAll('main section[id]:not(.hero)');
  const last = [...sections].at(-1);
  if (!last) return; // case-study pages load this module but have no anchor sections
  const fit = () => {
    last.style.minHeight = '';
    const below = document.documentElement.scrollHeight - (last.getBoundingClientRect().bottom + scrollY); // the footer
    const natural = last.offsetHeight;
    // centred at max scroll (min-height never shrinks it), capped so it never adds more than 10% of the window
    last.style.minHeight = `${Math.min(innerHeight - 2 * below, natural + 0.1 * innerHeight)}px`;
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; // html's scroll-padding (for the nav) still applies; cancel it
    sections.forEach((s) => { s.style.scrollMarginTop = `${(innerHeight - s.offsetHeight) / 2 - pad}px`; });
  };
  fit();
  document.fonts.ready.then(fit); // web fonts change section heights; images have fixed width/height
  window.addEventListener('resize', fit);
  document.addEventListener('sections:resized', fit); // a section changed height without a resize (show-all.js)
}
