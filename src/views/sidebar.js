// The profile picker: search, filter chips, bulk actions and the checklist.

import { PROFILES } from '../data/index.js';
import { DISH_LABEL } from '../data/normalize.js';
import { $, esc } from '../lib/util.js';
import { matcher } from '../lib/search.js';
import { state, emit, on, select, undo, canUndo, color, defaultSelection, set } from '../store.js';
import { openDetails } from './details.js';

const heightBand = (p) => (p.low ? 'low' : Math.max(...p.hs, 0) >= 12 ? 'tall' : 'medium');

const FILTERS = {
  fPop: {
    key: 'pop',
    single: true,
    opts: [
      ['all', 'All'],
      ['popular', 'Popular'],
      ['sel', 'Selected'],
    ],
  },
  fSculpt: {
    key: 'sculpt',
    opts: [
      ['sculpted', 'Sculpted'],
      ['uniform', 'Uniform'],
    ],
  },
  fDish: { key: 'dish', opts: [...new Set(PROFILES.map((p) => p.dish))].sort().map((d) => [d, DISH_LABEL[d]]) },
  fHt: {
    key: 'ht',
    opts: [
      ['low', 'Low profile'],
      ['medium', 'Medium'],
      ['tall', 'Tall (12 mm+)'],
    ],
  },
};

export function visible() {
  const match = matcher(state.q);
  return PROFILES.filter((p) => {
    if (state.pop === 'popular' && p.pop !== 1) return false;
    if (state.pop === 'sel' && !state.sel.includes(p.id)) return false;
    if (state.sculpt.size && !state.sculpt.has(p.sculpted ? 'sculpted' : 'uniform')) return false;
    if (state.dish.size && !state.dish.has(p.dish)) return false;
    if (state.ht.size && !state.ht.has(heightBand(p))) return false;
    if (!match(p, DISH_LABEL[p.dish])) return false;
    return true;
  }).sort((a, b) => a.pop - b.pop || a.name.localeCompare(b.name));
}

function renderChips() {
  for (const [id, f] of Object.entries(FILTERS)) {
    $('#' + id).innerHTML = f.opts
      .map(([v, l]) => {
        const on = f.single ? state[f.key] === v : state[f.key].has(v);
        return `<button type="button" class="chip" data-f="${id}" data-v="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
      })
      .join('');
  }
}

const subtitle = (p) =>
  [p.pop === 1 ? 'Popular' : '', p.sculpted ? 'Sculpted' : 'Uniform', DISH_LABEL[p.dish], p.low ? 'low profile' : '']
    .filter(Boolean)
    .join(' · ');

function renderList() {
  const v = visible();
  $('#cnt').textContent = `${v.length} of ${PROFILES.length} profiles listed · ${state.sel.length} selected`;
  $('#list').innerHTML = v.length
    ? v
        .map(
          (p) => `<li data-id="${esc(p.id)}" style="--c:${color(p.id)}">
  <label><input type="checkbox" ${state.sel.includes(p.id) ? 'checked' : ''} data-id="${esc(p.id)}">
  <span class="nm">${esc(p.name)}<small>${esc(subtitle(p))}</small></span></label>
  <button class="info" type="button" data-info="${esc(p.id)}" aria-label="Details for ${esc(p.name)}">i</button></li>`,
        )
        .join('')
    : '<li class="cnt">No profiles match. Clear a filter or the search.</li>';
  $('#stSel').textContent = state.sel.length;
  $('#stAll').textContent = PROFILES.length;
  $('#bUndo').disabled = !canUndo();
}

export function highlight(id) {
  if (state.hover === id) return;
  state.hover = id;
  emit('hover');
  document.querySelectorAll('#list li').forEach((li) => li.classList.toggle('hl', li.dataset.id === id));
}

export function initSidebar() {
  const aside = $('aside');
  $('#q').addEventListener('input', (e) => {
    state.q = e.target.value;
    renderList();
  });
  aside.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) {
      const f = FILTERS[chip.dataset.f];
      if (f.single) set({ [f.key]: chip.dataset.v }, 'filters');
      else {
        const s = state[f.key];
        s.has(chip.dataset.v) ? s.delete(chip.dataset.v) : s.add(chip.dataset.v);
        emit('filters');
      }
      return;
    }
    const info = e.target.closest('[data-info]');
    if (info) openDetails(info.dataset.info);
  });
  $('#list').addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    if (id) select(e.target.checked ? [...state.sel, id] : state.sel.filter((x) => x !== id));
  });
  $('#list').addEventListener('mouseover', (e) => {
    const li = e.target.closest('li[data-id]');
    if (li && state.sel.includes(li.dataset.id)) highlight(li.dataset.id);
  });
  $('#list').addEventListener('mouseleave', () => highlight(null));
  $('#bPop').onclick = () => select(defaultSelection());
  $('#bAll').onclick = () => select([...new Set([...state.sel, ...visible().map((p) => p.id)])]);
  $('#bNone').onclick = () => select([]);
  $('#bUndo').onclick = undo;

  on('filters', () => {
    renderChips();
    renderList();
  });
  on('sel', renderList);
  renderChips();
  renderList();
}
