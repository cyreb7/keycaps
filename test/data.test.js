import { describe, expect, it } from 'vitest';
import research from '../data/profiles.json';
import cad from '../data/cad.json';
import { mergeProfiles, cadPeakRows, DROP, DEFAULT_ON } from '../src/data/merge.js';
import { normalizeProfile } from '../src/data/normalize.js';
import { ROWS } from '../src/lib/rows.js';

const profiles = mergeProfiles(research, cad).map(normalizeProfile);
const get = (id) => profiles.find((p) => p.id === id);

describe('profile data', () => {
  it('has unique ids', () => {
    expect(new Set(profiles.map((p) => p.id)).size).toBe(profiles.length);
  });

  it('drops unverified entries and adds the CAD-only profiles', () => {
    for (const id of DROP) expect(get(id)).toBeUndefined();
    for (const id of Object.keys(cad.newProfiles)) expect(get(id)).toBeDefined();
  });

  it('selects exactly the default eight on first visit', () => {
    expect(
      profiles
        .filter((p) => p.defaultOn)
        .map((p) => p.id)
        .sort(),
    ).toEqual([...DEFAULT_ON].sort());
  });

  it('gives every profile at least three of rows 1–4 with plausible heights', () => {
    for (const p of profiles) {
      const hs = ROWS.map((k) => p.rows[k]).filter((v) => v != null);
      expect(hs.length, p.id).toBeGreaterThanOrEqual(3);
      for (const h of hs) expect(h, p.id).toBeGreaterThan(1);
      for (const h of hs) expect(h, p.id).toBeLessThan(20);
    }
  });

  it('gives uniform profiles flat, equal rows', () => {
    for (const p of profiles.filter((q) => !q.sculpted)) {
      expect(new Set(p.hs).size, p.id).toBe(1);
      for (const k of ROWS) expect(p.ang[k], p.id).toBe(0);
    }
  });

  it('tilts upper rows toward the typist for SA (page sign: positive = toward)', () => {
    const sa = get('sa');
    expect(sa.ang.R1).toBeGreaterThan(0);
    expect(sa.ang.R4).toBeLessThan(0);
  });

  it('puts the top inside the base', () => {
    for (const p of profiles) {
      expect(p.tw, p.id).toBeLessThan(p.bw);
      expect(p.td, p.id).toBeLessThan(p.bd + 0.01);
    }
  });
});

describe('CAD models', () => {
  it('reference profiles that exist', () => {
    const ids = new Set([...research.map((p) => p.id), ...Object.keys(cad.newProfiles)]);
    for (const m of cad.models) expect(ids.has(m.id), m.id).toBe(true);
    for (const m of cad.models) expect(cad.sources[m.source], m.id).toBeDefined();
  });

  it('agree with independent research heights within 0.6 mm once converted to the highest point', () => {
    // KeyV2 measures height at the centre of the top; research measured the highest point.
    for (const id of ['cherry', 'sa']) {
      const m = cad.models.find((x) => x.id === id);
      const peak = cadPeakRows(m);
      const r = research.find((x) => x.id === id);
      for (const k of ROWS) expect(Math.abs(peak[k] - r.rows[k]), `${id} ${k}`).toBeLessThan(0.6);
    }
  });
});
