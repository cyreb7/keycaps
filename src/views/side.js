// Side view: each row's key cut front to back through its middle, drawn to
// scale. Cylindrical dishes curve only side to side, so their cut is straight;
// spherical and saddle dishes show a curve.

import { sideSection } from '../lib/geometry.js';
import { ALL_ROWS, PITCH, ROWS, rowName } from '../lib/rows.js';
import { $, esc, f1 } from '../lib/util.js';
import { DISH_LABEL } from '../data/normalize.js';
import { state, selected, color, on, set } from '../store.js';

/** Rows to draw: R1–R4, or every row some selected profile has. */
export const shownRows = () => (state.xrows ? ALL_ROWS.filter((k) => selected().some((p) => p.rows[k] != null)) : ROWS);

const tallest = (list, ks) => Math.max(10, ...list.flatMap((p) => ks.map((k) => p.rows[k] ?? 0))) + 1;

const tiltWords = (a) => (a > 0 ? `tilted ${f1(a)}° toward you` : a < 0 ? `tilted ${f1(-a)}° away` : 'level');

function keyShape(p, k, i, X, Y, opts) {
  const s = sideSection(p, k);
  const cx = i * PITCH + PITCH / 2;
  const c = color(p.id);
  const px = ([x, y]) => `${X(cx + x).toFixed(1)},${Y(y).toFixed(1)}`;
  // body: base → back wall → centre cut → front wall → base
  const cut = s.cut.map(px).join(' L');
  const body = `M${X(cx - s.half)},${Y(0)} L${cut} L${X(cx + s.half)},${Y(0)}Z`;
  const tip = `${esc(p.name)} ${rowName(k)}: ${f1(p.rows[k])} mm tall, ${tiltWords(p.ang[k])}`;
  let g = `<path d="${body}" fill="${opts.overlay ? 'none' : 'var(--keyfill)'}" stroke="${c}" stroke-width="2" stroke-linejoin="round" data-tip="${tip}"/>`;
  if (opts.labels) {
    const top = Math.max(s.rimBack[1], s.rimFront[1]);
    g += `<text x="${X(cx)}" y="${Y(top) - 7}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--ink)">${f1(p.rows[k])}</text>`;
  }
  return g;
}

export function sideSVG(list, W, opts) {
  const { ks, maxH } = opts;
  const pad = 8;
  const padL = 34;
  const labH = 34;
  const s = (W - pad - padL) / (ks.length * PITCH);
  const H = Math.ceil(maxH * s) + labH + 26;
  const X = (x) => padL + x * s;
  const Y = (y) => H - labH - y * s;

  let g = '';
  for (let y = 0; y <= maxH; y += 5) {
    g += `<line x1="${padL}" x2="${W - pad}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)" ${y ? 'stroke-dasharray="2 4"' : ''}/>`;
    g += `<text x="${padL - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${y}</text>`;
  }
  g += `<text x="${padL - 6}" y="${Y(maxH) - 8}" text-anchor="end" font-size="12" fill="var(--mute)">mm</text>`;
  ks.forEach((k, i) => {
    g += `<text x="${X(i * PITCH + PITCH / 2)}" y="${H - labH + 16}" text-anchor="middle" font-size="13" fill="var(--mute)">${rowName(k)}</text>`;
  });
  for (const p of list) {
    const dim = state.hover && state.hover !== p.id;
    const keys = ks.map((k, i) => (p.rows[k] == null ? '' : keyShape(p, k, i, X, Y, opts))).join('');
    g += `<g data-pid="${esc(p.id)}" opacity="${dim ? 0.18 : 1}">${keys}</g>`;
  }
  g += `<text x="${padL}" y="${H - 4}" font-size="12" fill="var(--mute)">← back</text>`;
  g += `<text x="${W - pad}" y="${H - 4}" text-anchor="end" font-size="12" fill="var(--mute)">front, toward you →</text>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Side view">${g}</svg>`;
}

function render() {
  const out = $('#sideOut');
  const list = selected();
  if (!list.length) {
    out.innerHTML = '<div class="empty">Select one or more profiles in the list to draw them.</div>';
    return;
  }
  const ks = shownRows();
  const maxH = tallest(list, ks);
  if (state.mode === 'over') {
    const legend = list
      .map((p) => `<span data-pid="${esc(p.id)}"><i class="sw" style="--c:${color(p.id)}"></i>${esc(p.name)}</span>`)
      .join('');
    const extra =
      list.length > 8
        ? '<p class="note">Only eight colours are used; profiles beyond the eighth are grey. Hover a name in the list to pick one out, or switch to Separate.</p>'
        : '';
    out.innerHTML = `<div class="ovl"><div class="legend">${legend}</div><div class="side" id="ovSvg"></div>${extra}</div>`;
    const el = $('#ovSvg');
    el.innerHTML = sideSVG(list, el.clientWidth || 600, { overlay: true, maxH, ks });
    return;
  }
  out.innerHTML = `<div class="grid wide">${list
    .map(
      (p) => `<div class="card" data-pid="${esc(p.id)}" style="--c:${color(p.id)}"><div class="t">
  <h3 data-info="${esc(p.id)}"><i class="sw"></i> ${esc(p.name)}</h3><span>${p.sculpted ? 'Sculpted' : 'Uniform'} · ${DISH_LABEL[p.dish]}</span></div><div class="side"></div></div>`,
    )
    .join('')}</div>`;
  out.querySelectorAll('.card').forEach((card) => {
    const el = card.querySelector('.side');
    const p = list.find((x) => x.id === card.dataset.pid);
    el.innerHTML = sideSVG([p], el.clientWidth || 300, { labels: true, maxH, ks });
  });
}

function dimOthers() {
  document.querySelectorAll('#sideOut g[data-pid]').forEach((g) => {
    g.setAttribute('opacity', state.hover && g.dataset.pid !== state.hover ? 0.18 : 1);
  });
}

function pressed() {
  $('#mGrid').setAttribute('aria-pressed', state.mode === 'grid');
  $('#mOver').setAttribute('aria-pressed', state.mode === 'over');
  $('#x4').setAttribute('aria-pressed', !state.xrows);
  $('#x6').setAttribute('aria-pressed', state.xrows);
}

export function initSide() {
  $('#mGrid').onclick = () => set({ mode: 'grid' }, 'side');
  $('#mOver').onclick = () => set({ mode: 'over' }, 'side');
  $('#x4').onclick = () => set({ xrows: false }, 'rows');
  $('#x6').onclick = () => set({ xrows: true }, 'rows');
  on('sel', render);
  on('rows', render);
  on('side', render);
  on('side', pressed);
  on('rows', pressed);
  on('hover', dimOthers);
  let lastW = 0;
  const ro = new ResizeObserver(() => {
    const w = $('#sideOut').clientWidth;
    if (Math.abs(w - lastW) > 4) {
      lastW = w;
      render();
    }
  });
  ro.observe($('#sideOut'));
  pressed();
  render();
}
