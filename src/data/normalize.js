// Turn merged profile records into the shape the views draw from, filling
// gaps with typical values and recording which ones were filled.

import { ROWS } from '../lib/rows.js';
import { num, unique } from '../lib/util.js';

export const DISH_LABEL = {
  spherical: 'Spherical',
  cylindrical: 'Cylindrical',
  flat: 'Flat',
  saddle: 'Saddle',
  convex: 'Convex',
};

export function dishKind(d) {
  d = String(d || '').toLowerCase();
  if (d.includes('saddle')) return 'saddle';
  if (d.includes('spher')) return 'spherical';
  if (d.includes('cyl')) return 'cylindrical';
  if (d.includes('flat') || d.includes('none')) return 'flat';
  if (d.includes('convex')) return 'convex';
  return 'cylindrical';
}

const DEFAULT_DISH_DEPTH = { spherical: 1.0, cylindrical: 0.6, flat: 0, saddle: 0.5, convex: 0.3 };
const DEFAULT_SCULPT_TILT = { R1: 8, R2: 4, R3: 0, R4: -6 };

function cornerRadius(shape, tw, td) {
  const m = Math.min(tw, td) / 2;
  const round = shape.includes('circ') || shape.includes('oval') || (shape.includes('round') && !shape.includes('square'));
  if (round) return m * 0.96;
  if (shape.includes('rounded')) return Math.min(3, m * 0.45);
  if (shape.includes('square')) return 1.4;
  return 2.2;
}

export function normalizeProfile(r, i) {
  const filled = [];
  const low = !!r.lowProfile;
  const sculpted = String(r.sculpt || '')
    .toLowerCase()
    .startsWith('sculpt');
  const rr = r.rows || {};

  const rows = {};
  const any = Object.values(rr)
    .map(num)
    .find((v) => v != null);
  for (const k of ROWS) {
    let v = num(rr[k]);
    if (v == null && any != null && !sculpted) v = any;
    rows[k] = v;
  }
  for (const k of ['R0', 'R5']) rows[k] = num(rr[k]);

  const ra = r.rowAngles || null;
  const ang = {};
  for (const k of ROWS) {
    let v = ra ? num(ra[k]) : null;
    if (v == null) {
      v = sculpted ? DEFAULT_SCULPT_TILT[k] : 0;
      if (sculpted && rows[k] != null) filled.push('row angles');
    }
    ang[k] = v;
  }
  ang.R0 = ra && num(ra.R0) != null ? num(ra.R0) : sculpted ? ang.R1 + 4 : 0;
  ang.R5 = ra && num(ra.R5) != null ? num(ra.R5) : ang.R4;

  const dish = dishKind(r.dish);
  let dd = num(r.dishDepth);
  if (dd == null) {
    dd = DEFAULT_DISH_DEPTH[dish];
    if (dish !== 'flat') filled.push('dish depth');
  }

  let bw = num(r.bottomWidth);
  let bd = num(r.bottomDepth);
  if (bw == null) {
    bw = low ? 17.5 : 18.2;
    filled.push('base size');
  }
  if (bd == null) bd = low ? Math.min(bw, 16.5) : bw;

  let tw = num(r.topWidth);
  let td = num(r.topDepth);
  if (tw == null) {
    tw = low ? 15 : sculpted ? 12.4 : 13.5;
    filled.push('top size');
  }
  if (td == null) td = sculpted && !low ? tw + 1.2 : tw;

  const shape = String(r.topShape || 'rounded-square').toLowerCase();

  return {
    ...r,
    idx: i,
    id: String(r.id || r.name || i),
    name: String(r.name || r.id || 'Unnamed'),
    aliases: r.aliases || [],
    rows,
    ang,
    dish,
    dd,
    bw,
    bd,
    tw,
    td,
    shape,
    rad: cornerRadius(shape, tw, td),
    sculpted,
    low,
    pop: num(r.popularity) || 3,
    filled: unique(filled),
    hs: ROWS.map((k) => rows[k]).filter((v) => v != null),
  };
}

export const shapeLabel = (p) =>
  p.shape.includes('oval') ? 'oval' : p.rad >= (Math.min(p.tw, p.td) / 2) * 0.9 ? 'round' : p.rad > 2 ? 'rounded square' : 'square';

export const shortMaker = (p) =>
  String(p.maker || '')
    .split(/[;(]/)[0]
    .replace(/,\s*$/, '')
    .trim();
