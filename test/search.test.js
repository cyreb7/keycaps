import { describe, expect, it } from 'vitest';
import research from '../data/profiles.json';
import cad from '../data/cad.json';
import { mergeProfiles } from '../src/data/merge.js';
import { normalizeProfile, DISH_LABEL } from '../src/data/normalize.js';
import { matcher } from '../src/lib/search.js';

const profiles = mergeProfiles(research, cad).map(normalizeProfile);
const find = (q) => profiles.filter((p) => matcher(q)(p, DISH_LABEL[p.dish])).map((p) => p.id);

describe('search', () => {
  it('matches names by word prefix, not attributes by fragment', () => {
    expect(find('cyl')).toEqual(['cherry']);
    expect(find('GMK CYL')).toEqual(['cherry']);
  });

  it('still finds whole descriptive keywords', () => {
    expect(find('cylindrical').length).toBeGreaterThan(10);
    expect(find('cylindrical').every((id) => profiles.find((p) => p.id === id).dish === 'cylindrical')).toBe(true);
    expect(find('low profile')).toContain('lsa');
  });

  it('ignores punctuation inside names', () => {
    expect(find('sap')).toContain('sa-p');
    expect(find('sa')).toContain('sa');
  });

  it('shows everything for an empty query', () => {
    expect(find('  ')).toHaveLength(profiles.length);
  });
});
