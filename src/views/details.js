// Profile details dialog: every number, where it came from, and sources.

import { byId } from '../data/index.js';
import { DISH_LABEL, shapeLabel } from '../data/normalize.js';
import { ALL_ROWS } from '../lib/rows.js';
import { $, esc, f1 } from '../lib/util.js';
import { color, isSelected, on, toggle } from '../store.js';

let openId = null;

const rowList = (rows, keys, unit) =>
  keys
    .filter((k) => rows[k] != null)
    .map((k) => `${k} ${f1(rows[k])}${unit}`)
    .join(' · ');

const tiltText = (p) =>
  p.sculpted
    ? ALL_ROWS.filter((k) => p.rows[k] != null)
        .map((k) => `${k} ${f1(Math.abs(p.ang[k]))}° ${p.ang[k] > 0 ? 'toward' : p.ang[k] < 0 ? 'away' : ''}`.trim())
        .join(' · ')
    : 'none (flat rows)';

export function openDetails(id) {
  const p = byId.get(id);
  if (!p) return;
  openId = id;
  const d = $('#dlg');
  const on_ = isSelected(id);
  const pv = p.provenance || {};
  const facts = [
    ['Also called', p.aliases.join(', ')],
    ['Maker', p.maker],
    ['Introduced', p.year],
    ['Sculpt', p.sculpted ? 'Sculpted: each row has its own height and angle' : 'Uniform: every row is the same'],
    ['Dish', `${DISH_LABEL[p.dish]}${p.dish === 'flat' ? '' : `, about ${f1(p.dd)} mm deep`}`],
    ['Top', `${shapeLabel(p)}, ${f1(p.tw)} × ${f1(p.td)} mm`],
    ['Base', `${f1(p.bw)} × ${f1(p.bd)} mm`],
    ['Row heights', rowList(p.rows, ALL_ROWS, '') + ' mm'],
    ['Row tilt', tiltText(p)],
    ['Stems', (p.stems || []).join(', ')],
    ['Materials', (p.materials || []).join(', ')],
    ['Data', p.confidence],
    ...(pv.heights && pv.heights === pv.angles && pv.angles === pv.shape
      ? [['Measurements from', pv.heights]]
      : [
          ['Heights from', pv.heights],
          ['Tilt from', pv.angles || (p.sculpted ? 'Typical values (not measured)' : '')],
          ['Dish and top from', pv.shape],
        ]),
    ['CAD model heights', p.cad && pv.heights !== p.cad.label ? rowList(p.cad.rows, ALL_ROWS, '') + ' mm (highest point)' : ''],
    ['CAD note', p.cad?.note],
    ['Filled with typical values', p.filled.join(', ')],
    ['Notes', p.notes],
  ].filter(([, v]) => v !== '' && v != null);
  const sources = (p.sources || []).filter((u) => /^https?:\/\//.test(u));

  d.style.setProperty('--c', on_ ? color(id) : 'var(--band)');
  d.innerHTML = `<div class="dh"><div><h2>${esc(p.name)}</h2>${p.description ? `<p>${esc(p.description)}</p>` : ''}</div>
  <button class="x" type="button" aria-label="Close" data-close>×</button></div>
  <div class="db"><dl>${facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  ${sources.length ? `<p class="lab">Sources</p><div class="src">${sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join('')}</div>` : ''}
  <div class="tg"><button class="btn pri" type="button" data-toggle="${esc(id)}">${on_ ? 'Remove from comparison' : 'Add to comparison'}</button></div></div>`;
  if (!d.open) d.showModal();
}

export function initDetails() {
  const d = $('#dlg');
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
    const t = e.target.closest('[data-toggle]');
    if (t) toggle(t.dataset.toggle);
  });
  d.addEventListener('close', () => (openId = null));
  on('sel', () => openId && d.open && openDetails(openId));
  // any [data-info] element outside the sidebar opens details
  $('main').addEventListener('click', (e) => {
    const i = e.target.closest('[data-info]');
    if (i) openDetails(i.dataset.info);
  });
}
