// The profile set the page draws: research + CAD models, normalised.
import research from '../../data/profiles.json';
import cad from '../../data/cad.json';
import { mergeProfiles } from './merge.js';
import { normalizeProfile } from './normalize.js';

export const PROFILES = mergeProfiles(research, cad).map(normalizeProfile);
export const byId = new Map(PROFILES.map((p) => [p.id, p]));
