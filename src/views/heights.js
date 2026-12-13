// Row heights: one line per profile, a numbered dot per row.

import { rowName } from '../lib/rows.js';
import { $, esc, f1 } from '../lib/util.js';
import { state, selected, color, on, set } from '../store.js';
import { shownRows } from './side.js';

/** Group rows whose heights sit too close to draw as separate dots. */
export function cluster(items, gap) {
  const out = [];
  for (const it of [...items].sort((a, b) => a[1] - b[1])) {
    const g = out[out.length - 1];
    if (g && it[1] - g[g.length - 1][1] < gap) g.push(it);
    else out.push([it]);
  }
  return out;
}

const SORTS = {
  r3: (p) => p.rows.R3 ?? p.hs[0],
  max: (p) => Math.max(...p.hs),
  spread: (p) => Math.max(...p.hs) - Math.min(...p.hs),
};

function render() {
  const out = $('#htOut');
  const ks = shownRows();
  const vals = (p) => ks.map((k) => p.rows[k]).filter((v) => v != null);
  const list = selected().filter((p) => vals(p).length);
  if (!list.length) {
    out.innerHTML = '<div class="empty">Nothing selected yet.</div>';
    return;
  }
  const key = SORTS[state.hsort];
  list.sort((a, b) => key(b) - key(a));
  const top = Math.ceil((Math.max(...list.flatMap(vals)) + 1) / 5) * 5;
  const pc = (v) => ((v / top) * 100).toFixed(2) + '%';
  const ticks = [];
  for (let t = 0; t <= top; t += 5) ticks.push(t);

  const row = (p) => {
    const vs = vals(p);
    const lo = Math.min(...vs);
    const hi = Math.max(...vs);
    const same = hi - lo < 0.05;
    const dots = same
      ? `<span class="d u" style="left:${pc(lo)}" data-tip="${esc(p.name)}: every row ${f1(lo)} mm">all</span>`
      : cluster(
          ks.filter((k) => p.rows[k] != null).map((k) => [k, p.rows[k]]),
          top * 0.032,
        )
          .map((g) => {
            const v = g.reduce((a, x) => a + x[1], 0) / g.length;
            const tip = g.map(([k, h]) => `${rowName(k)} ${f1(h)} mm`).join(', ');
            return `<span class="d${g.length > 1 ? ' u' : ''}" style="left:${pc(v)}" data-tip="${esc(p.name)}: ${tip}">${g.map((x) => x[0].slice(1)).join('·')}</span>`;
          })
          .join('');
    return `<div class="hrow" data-pid="${esc(p.id)}" style="--c:${color(p.id)}">
  <span class="n" data-info="${esc(p.id)}"><i class="sw"></i>${esc(p.name)}</span>
  <div class="trk"><span class="rng" style="left:${pc(lo)};width:${pc(hi - lo)}"></span>${dots}</div>
  <span class="v">${same ? f1(lo) : `${f1(lo)}–${f1(hi)}`} mm</span></div>`;
  };

  out.innerHTML = `<div class="hts">
  <div class="axis">${ticks.map((t) => `<span style="left:${pc(t)}">${t}${t === top ? ' mm' : ''}</span>`).join('')}</div>
  <div class="hwrap"><div class="gridl">${ticks.map((t) => `<i style="left:${pc(t)}"></i>`).join('')}</div>${list.map(row).join('')}</div></div>`;
}

const BTN = { hR3: 'r3', hMax: 'max', hSpread: 'spread' };
function pressed() {
  for (const [id, v] of Object.entries(BTN)) $('#' + id).setAttribute('aria-pressed', state.hsort === v);
}

export function initHeights() {
  for (const [id, v] of Object.entries(BTN)) $('#' + id).onclick = () => set({ hsort: v }, 'heights');
  on('sel', render);
  on('rows', render);
  on('heights', render);
  on('heights', pressed);
  pressed();
  render();
}
