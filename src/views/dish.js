// Dish and top shape: a shaded, contoured top-down map of each top surface,
// plus centre cuts left–right and back–front with depth exaggerated.

import { dishZ, inRoundRect } from '../lib/geometry.js';
import { cssColor, rgb } from '../lib/color.js';
import { $, esc, f1 } from '../lib/util.js';
import { DISH_LABEL, shapeLabel } from '../data/normalize.js';
import { selected, color, on } from '../store.js';

const N = 180; // canvas pixels
const SPAN = 19.5; // mm shown
const CONTOUR = 0.1; // mm between contour lines
const LIGHT = [-0.5, -0.6, 0.62];

export function drawDishMap(canvas, p) {
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const s = N / SPAN;
  const [cr, cg, cb] = rgb(cssColor(color(p.id)));
  const [br, bg, bb] = rgb(cssColor('var(--panel)'));
  const dark = (br + bg + bb) / 3 < 100;
  const hw = p.tw / 2;
  const hd = p.td / 2;
  const z = (x, y) => dishZ(p, x / hw, y / hd);
  const ln = Math.hypot(...LIGHT);
  const at = (i) => (i + 0.5) / s - SPAN / 2;

  const Z = new Float32Array(N * N);
  const IN = new Uint8Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      if (inRoundRect(at(i), at(j), hw, hd, p.rad)) {
        IN[k] = 1;
        Z[k] = z(at(i), at(j));
      }
    }
  const level = (k) => Math.floor(Z[k] / CONTOUR + 1e-6);

  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = at(i);
      const y = at(j);
      const k = j * N + i;
      let r = br;
      let g = bg;
      let b = bb;
      if (inRoundRect(x, y, p.bw / 2, p.bd / 2, 2.2)) {
        const m = dark ? 1.45 : 0.9;
        r *= m;
        g *= m;
        b *= m;
      }
      if (IN[k]) {
        const e = 0.08;
        const nx = (-(z(x + e, y) - z(x - e, y)) / (2 * e)) * 3;
        const ny = (-(z(x, y + e) - z(x, y - e)) / (2 * e)) * 3;
        const sh = Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / Math.hypot(nx, ny, 1) / ln);
        const t = 0.5 + 0.62 * sh;
        r = cr * t + 34 * sh;
        g = cg * t + 34 * sh;
        b = cb * t + 34 * sh;
        if (p.dish !== 'flat') {
          const l0 = level(k);
          const edge = (i + 1 < N && IN[k + 1] && level(k + 1) !== l0) || (j + 1 < N && IN[k + N] && level(k + N) !== l0);
          if (edge) {
            r *= 0.7;
            g *= 0.7;
            b *= 0.7;
          }
        }
      }
      const o = k * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}

function cutSVG(p, axis) {
  const W = 120;
  const H = 46;
  const half = (axis === 'u' ? p.tw : p.td) / 2;
  const s = (W - 10) / 19;
  const exaggerate = 4;
  const pts = [];
  for (let j = 0; j <= 30; j++) {
    const t = -1 + (2 * j) / 30;
    const zz = axis === 'u' ? dishZ(p, t, 0) : dishZ(p, 0, t);
    pts.push(`${(W / 2 + t * half * s).toFixed(1)},${(14 - zz * s * exaggerate).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><line x1="5" x2="${W - 5}" y1="14" y2="14" stroke="var(--line)" stroke-dasharray="2 3"/><polyline points="${pts.join(' ')}" fill="none" stroke="${color(p.id)}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}

function render() {
  const out = $('#dishOut');
  const list = selected();
  if (!list.length) {
    out.innerHTML = '<div class="empty">Nothing selected yet.</div>';
    return;
  }
  out.innerHTML = `<div class="grid dishg">${list
    .map(
      (p) => `<div class="card dish" data-pid="${esc(p.id)}" style="--c:${color(p.id)}">
  <div class="t"><h3 data-info="${esc(p.id)}"><i class="sw"></i> ${esc(p.name)}</h3><span>${DISH_LABEL[p.dish]}</span></div>
  <canvas aria-label="Top-down dish map of ${esc(p.name)}"></canvas>
  <p class="cap"><b>${p.dish === 'flat' ? 'Flat top' : `${f1(p.dd)} mm ${DISH_LABEL[p.dish].toLowerCase()} dish`}</b> · ${shapeLabel(p)} top ${f1(p.tw)} × ${f1(p.td)} mm</p>
  <div class="sec"><div>${cutSVG(p, 'u')}Left–right</div><div>${cutSVG(p, 'v')}Back–front</div></div></div>`,
    )
    .join('')}</div>`;
  out.querySelectorAll('.card').forEach((c, i) => drawDishMap(c.querySelector('canvas'), list[i]));
}

export function initDish() {
  on('sel', render);
  on('theme', render);
  render();
}
