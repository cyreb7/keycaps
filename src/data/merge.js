// Combine the researched profile list (profiles.json) with dimensions taken
// from open-source CAD models (cad.json). Both files use the Signature
// Plastics tilt sign (negative = faces the typist); the output uses the
// page's sign (positive = faces the typist).

import { centreToPeak } from '../lib/geometry.js';

/** Entries that research could not confirm exist as named profiles. */
export const DROP = new Set(['hsa', 'sky']);

/** Selected on a first visit: the most common eight, one colour each. */
export const DEFAULT_ON = ['cherry', 'oem', 'sa', 'dsa', 'xda', 'mt3', 'kat', 'mbk'];

const isEstimated = (p) => /estim/i.test(p.confidence || '');
const isUniform = (p) =>
  !String(p.sculpt || '')
    .toLowerCase()
    .startsWith('sculpt');
const mapRows = (rows, fn) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, fn(v, k)]));
const round2 = (v) => Math.round(v * 100) / 100;

/** A CAD model's row heights expressed as highest point, like the research data. */
export function cadPeakRows(m) {
  if (m.heightAt === 'peak') return { ...m.rows };
  return mapRows(m.rows, (c, k) => round2(centreToPeak(c, m.top[1], m.tilt[k] ?? 0)));
}

function applyModel(p, m, src) {
  const peak = cadPeakRows(m);
  const cadLabel = `${src.name}, ${m.file}`;
  const useHeights = p.isNew || (m.useHeights !== false && isEstimated(p));
  const out = {
    ...p,
    rows: useHeights ? peak : p.rows,
    rowAngles: { ...m.tilt },
    dish: m.dish || p.dish,
    dishDepth: m.dishDepth ?? p.dishDepth,
    bottomWidth: m.bottom[0],
    bottomDepth: m.bottom[1],
    topWidth: m.top[0],
    topDepth: m.top[1],
    sources: [...(p.sources || []), src.url],
    cad: { label: cadLabel, url: src.url, rows: peak, note: m.note || '' },
    provenance: {
      heights: useHeights ? cadLabel : 'Research (see sources)',
      angles: cadLabel,
      shape: cadLabel,
    },
  };
  return out;
}

export function mergeProfiles(research, cad) {
  const models = new Map(cad.models.map((m) => [m.id, m]));
  const list = research.filter((p) => !DROP.has(p.id)).map((p) => ({ ...p }));

  for (const [id, info] of Object.entries(cad.newProfiles || {})) {
    if (!list.some((p) => p.id === id)) list.push({ id, ...info, isNew: true, rows: {}, sources: [] });
  }

  return list.map((p) => {
    const m = models.get(p.id);
    const q = m
      ? applyModel(p, m, cad.sources[m.source])
      : {
          ...p,
          provenance: {
            heights: 'Research (see sources)',
            angles: p.rowAngles ? 'Research (see sources)' : null,
            shape: 'Research (see sources)',
          },
        };
    if (q.rowAngles) {
      const flat = isUniform(q);
      q.rowAngles = mapRows(q.rowAngles, (v) => (v == null ? v : flat ? 0 : -v));
    }
    q.defaultOn = DEFAULT_ON.includes(q.id);
    delete q.isNew;
    return q;
  });
}
