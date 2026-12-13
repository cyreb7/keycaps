// Page-level behaviour: hover tooltips, section nav highlighting, hover
// linking from the overlay, theme changes and the footer summary.

import { PROFILES } from '../data/index.js';
import { $, $$ } from '../lib/util.js';
import { emit, state } from '../store.js';
import { highlight } from './sidebar.js';

function tooltips() {
  const tip = $('#tip');
  document.addEventListener('pointermove', (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) {
      tip.style.opacity = 0;
      return;
    }
    tip.textContent = t.getAttribute('data-tip');
    tip.style.opacity = 1;
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - r.width - 8, e.clientX + 14) + 'px';
    tip.style.top = Math.max(8, e.clientY - r.height - 12) + 'px';
  });
}

function sectionNav() {
  const links = $$('nav.sec a');
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
      }),
    { rootMargin: '-40% 0px -55% 0px' },
  );
  $$('main section').forEach((s) => io.observe(s));
}

function overlayHover() {
  $('main').addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-pid]');
    highlight(el && state.mode === 'over' && el.closest('#side') ? el.dataset.pid : null);
  });
}

function themeWatch() {
  const retheme = () => emit('theme');
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', retheme);
  new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

function footer() {
  const count = (re) => PROFILES.filter((p) => re.test(p.confidence || '')).length;
  const cad = PROFILES.filter((p) => p.cad).length;
  $('#foot').textContent =
    `${PROFILES.length} profiles: ${count(/official/i)} from manufacturer figures, ${count(/community/i)} community-measured, ` +
    `${count(/^CAD/i)} from open-source CAD models and ${count(/estim/i)} estimated. ${cad} take row tilt, dish and top size ` +
    `from 3D-printable CAD models (KeyV2, PseudoMakeMeKeyCapProfiles). Measurements vary between production runs and sources by a few tenths of a millimetre.`;
}

export function initChrome() {
  tooltips();
  sectionNav();
  overlayHover();
  themeWatch();
  footer();
}
