// Spec table: sortable, selected profiles or all of them.

import { PROFILES } from '../data/index.js';
import { DISH_LABEL, shortMaker } from '../data/normalize.js';
import { ROWS } from '../lib/rows.js';
import { $, esc, f1, num } from '../lib/util.js';
import { state, selected, color, isSelected, on, set } from '../store.js';

// [key, header, value for sorting, numeric]
const COLS = [
  ['name', 'Profile', (p) => p.name],
  ['maker', 'Maker', (p) => shortMaker(p)],
  ['sculpt', 'Sculpt', (p) => (p.sculpted ? 'Sculpted' : 'Uniform')],
  ['dish', 'Dish', (p) => DISH_LABEL[p.dish]],
  ...ROWS.map((r) => [r, r, (p) => p.rows[r], true]),
  ['dd', 'Dish mm', (p) => (p.dish === 'flat' ? 0 : p.dd), true],
  ['top', 'Top mm', (p) => p.tw * p.td, true],
  ['year', 'Year', (p) => num(p.year), true],
  ['conf', 'Data', (p) => p.confidence || ''],
];
const TEXT_COLS = new Set(['name', 'maker', 'sculpt', 'dish', 'conf']);

function sorted(list) {
  const [k, dir] = state.tsort;
  const c = COLS.find((x) => x[0] === k);
  return list.sort((a, b) => {
    if (!c) return isSelected(b.id) - isSelected(a.id) || a.name.localeCompare(b.name);
    const va = c[2](a);
    const vb = c[2](b);
    if (va == null || va === '') return 1;
    if (vb == null || vb === '') return -1;
    return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb))) * dir;
  });
}

const badge = (s) => {
  s = String(s || '');
  return s ? `<span class="conf${/estim/i.test(s) ? ' e' : ''}">${esc(s.replace(/\/.*/, ''))}</span>` : '';
};

const swatch = (p) =>
  isSelected(p.id)
    ? `<i class="sw" style="--c:${color(p.id)}"></i>`
    : '<i class="sw" style="--c:transparent;border:1.5px solid var(--mute)"></i>';

function render() {
  const list = sorted(state.tbl === 'sel' ? selected() : PROFILES.slice());
  const [k, dir] = state.tsort;
  const head = COLS.map(([key, label, , n]) => {
    const sort = key === k ? `aria-sort="${dir > 0 ? 'ascending' : 'descending'}"` : '';
    return `<th data-k="${key}" class="${n ? 'num' : ''}" ${sort}>${label}</th>`;
  }).join('');
  const cell = (label, html, cls = '') => `<td data-l="${label}"${cls ? ` class="${cls}"` : ''}>${html}</td>`;
  const body = list
    .map(
      (p) => `<tr data-pid="${esc(p.id)}">
  ${cell('Profile', `<span class="nm2" data-info="${esc(p.id)}">${swatch(p)}${esc(p.name)}</span>`)}
  <td data-l="Maker" class="mk" title="${esc(p.maker)}">${esc(shortMaker(p))}</td>
  ${cell('Sculpt', p.sculpted ? 'Sculpted' : 'Uniform')}${cell('Dish', DISH_LABEL[p.dish])}
  ${ROWS.map((r) => cell(r, f1(p.rows[r]), 'num')).join('')}
  ${cell('Dish mm', p.dish === 'flat' ? '0' : f1(p.dd), 'num')}${cell('Top mm', `${f1(p.tw)} × ${f1(p.td)}`, 'num')}
  ${cell('Year', esc(p.year ?? ''), 'num')}${cell('Data', badge(p.confidence))}</tr>`,
    )
    .join('');
  $('#tbl').innerHTML =
    `<thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${COLS.length}" class="cnt">Nothing selected yet.</td></tr>`}</tbody>`;
}

function pressed() {
  $('#tSel').setAttribute('aria-pressed', state.tbl === 'sel');
  $('#tAll').setAttribute('aria-pressed', state.tbl === 'all');
}

export function initTable() {
  $('#tSel').onclick = () => set({ tbl: 'sel' }, 'table');
  $('#tAll').onclick = () => set({ tbl: 'all' }, 'table');
  $('#tbl').addEventListener('click', (e) => {
    const th = e.target.closest('th');
    if (!th) return;
    const k = th.dataset.k;
    const dir = state.tsort[0] === k ? -state.tsort[1] : TEXT_COLS.has(k) ? 1 : -1;
    set({ tsort: [k, dir] }, 'table');
  });
  on('sel', render);
  on('table', render);
  on('table', pressed);
  pressed();
  render();
}
