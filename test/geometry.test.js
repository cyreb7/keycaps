import { describe, expect, it } from 'vitest';
import { centreToPeak, dishZ, inRoundRect, peakToCentre, roundRectOutline, sideSection } from '../src/lib/geometry.js';
import { cluster } from '../src/views/heights.js';

const key = (dish, extra = {}) => ({ dish, dd: 1, td: 13, bd: 18, rows: { R1: 12 }, ang: { R1: 10 }, ...extra });

describe('dishZ', () => {
  it('is deepest at the centre and level with the rim at the side edges', () => {
    for (const d of ['cylindrical', 'spherical', 'saddle']) {
      expect(dishZ(key(d), 0, 0)).toBeCloseTo(-1);
      expect(dishZ(key(d), 1, 0)).toBeCloseTo(0);
    }
  });

  it('runs a cylinder front to back at constant depth', () => {
    expect(dishZ(key('cylindrical'), 0, 0.9)).toBeCloseTo(-1);
  });

  it('rises away from the centre in every direction for a sphere', () => {
    const p = key('spherical');
    expect(dishZ(p, 0, 0.5)).toBeGreaterThan(dishZ(p, 0, 0));
    expect(dishZ(p, 0.5, 0)).toBeGreaterThan(dishZ(p, 0, 0));
  });

  it('falls front to back on a saddle while rising side to side', () => {
    const p = key('saddle');
    expect(dishZ(p, 0, 0.8)).toBeLessThan(dishZ(p, 0, 0));
    expect(dishZ(p, 0.8, 0)).toBeGreaterThan(dishZ(p, 0, 0));
  });

  it('is zero for a flat top', () => {
    expect(dishZ(key('flat'), 0.3, 0.3)).toBe(0);
  });
});

describe('heights', () => {
  it('converts between centre and highest point both ways', () => {
    const c = peakToCentre(14, 12.7, 13);
    expect(c).toBeLessThan(14);
    expect(centreToPeak(c, 12.7, 13)).toBeCloseTo(14);
  });

  it('puts the highest rim point of a side section at the quoted height', () => {
    const s = sideSection(key('spherical'), 'R1');
    expect(Math.max(s.rimBack[1], s.rimFront[1])).toBeCloseTo(12);
    expect(s.rimBack[1]).toBeGreaterThan(s.rimFront[1]); // tilted toward the typist: back is higher
  });
});

describe('rounded rectangle', () => {
  it('excludes the very corner and includes the middle', () => {
    expect(inRoundRect(0, 0, 5, 5, 2)).toBe(true);
    expect(inRoundRect(4.9, 4.9, 5, 5, 2)).toBe(false);
  });

  it('produces n points per corner', () => {
    expect(roundRectOutline(5, 5, 1, 6)).toHaveLength(24);
  });
});

describe('cluster', () => {
  it('merges values closer than the gap', () => {
    const g = cluster(
      [
        ['R1', 10],
        ['R2', 10.2],
        ['R3', 12],
      ],
      0.5,
    );
    expect(g.map((x) => x.map((y) => y[0]))).toEqual([['R1', 'R2'], ['R3']]);
  });
});
