// Keycap geometry shared by the 2D views and the 3D model. Units are mm.
// Tilt angles are degrees, positive = top faces the typist.

const rad = (deg) => (deg * Math.PI) / 180;

/**
 * Height of the top surface relative to its rim, at normalised position
 * u (left -1 → right +1) and v (back -1 → front +1). Negative is below the rim.
 */
export function dishZ(p, u, v) {
  const d = p.dd;
  switch (p.dish) {
    case 'cylindrical':
      return -d * (1 - u * u);
    case 'spherical': {
      const r2 = u * u + v * v;
      return r2 >= 1 ? 0 : -d * (1 - r2);
    }
    case 'saddle':
      // concave across the key, convex from back to front
      return -d * (1 - u * u) - 0.55 * d * v * v;
    case 'convex': {
      const r2 = Math.min(1, u * u + v * v);
      return d * (1 - r2) - d;
    }
    default:
      return 0;
  }
}

/** Heights in the data are to the highest point; a tilted top's centre sits lower. */
export const peakToCentre = (peak, topDepth, tiltDeg) => peak - (topDepth / 2) * Math.abs(Math.sin(rad(tiltDeg)));

export const centreToPeak = (centre, topDepth, tiltDeg) => centre + (topDepth / 2) * Math.abs(Math.sin(rad(tiltDeg)));

export const centreH = (p, row) => peakToCentre(p.rows[row], p.td, p.ang[row]);

/** Is (x, y) inside a rounded rectangle centred on the origin? */
export function inRoundRect(x, y, hw, hd, r) {
  const dx = Math.abs(x) - (hw - r);
  const dy = Math.abs(y) - (hd - r);
  if (dx <= 0 || dy <= 0) return Math.abs(x) <= hw && Math.abs(y) <= hd;
  return dx * dx + dy * dy <= r * r;
}

/** Points around a rounded rectangle, n per corner, counter-clockwise from +x. */
export function roundRectOutline(hw, hd, r, n) {
  r = Math.min(r, hw - 0.01, hd - 0.01);
  const corners = [
    [hw - r, hd - r],
    [-(hw - r), hd - r],
    [-(hw - r), -(hd - r)],
    [hw - r, -(hd - r)],
  ];
  const pts = [];
  corners.forEach(([cx, cy], q) => {
    for (let i = 0; i < n; i++) {
      const a = ((q + i / (n - 1)) * Math.PI) / 2;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  });
  return pts;
}

/**
 * Side view of one key, cut through its middle (u = 0).
 * Returns rim end points and the centre-cut polyline, in key-local mm with
 * x running back → front from the key centre and y up from the base.
 */
export function sideSection(p, row, steps = 20) {
  const a = rad(p.ang[row]);
  const h = centreH(p, row);
  const hd = p.td / 2;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const rimBack = [-hd * ca, h + hd * sa];
  const rimFront = [hd * ca, h - hd * sa];
  const cut = [];
  for (let j = 0; j <= steps; j++) {
    const v = -1 + (2 * j) / steps;
    cut.push([v * hd * ca, h - v * hd * sa + dishZ(p, 0, v)]);
  }
  return { rimBack, rimFront, cut, half: p.bd / 2 };
}
