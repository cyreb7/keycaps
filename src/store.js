// App state: which profiles are selected, their colour slots, view options
// and list filters. Views subscribe to topics and re-render when they change.

import { PROFILES, byId } from './data/index.js';

const KEY = 'kcpc.v1';
const SLOTS = 8; // validated categorical colours; extra profiles draw grey

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}
const saved = load();

export const defaultSelection = () => {
  const d = PROFILES.filter((p) => p.defaultOn);
  return (d.length ? d : PROFILES.filter((p) => p.pop === 1)).map((p) => p.id);
};

export const state = {
  sel: (Array.isArray(saved.sel) ? saved.sel : defaultSelection()).filter((id) => byId.has(id)),
  slots: saved.slots && typeof saved.slots === 'object' ? saved.slots : {},
  // list filters (not saved, except popularity)
  q: '',
  pop: saved.pop || 'all',
  sculpt: new Set(),
  dish: new Set(),
  ht: new Set(),
  // view options
  mode: saved.mode || 'grid',
  xrows: !!saved.xrows,
  hsort: saved.hsort || 'r3',
  rows3: saved.rows3 || 'all',
  tbl: saved.tbl || 'sel',
  tsort: saved.tsort || ['sel', 1],
  hover: null,
};

const SAVED_KEYS = ['sel', 'slots', 'pop', 'mode', 'xrows', 'hsort', 'rows3', 'tbl', 'tsort'];
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(SAVED_KEYS.map((k) => [k, state[k]]))));
  } catch {
    /* storage unavailable: preferences just won't survive a reload */
  }
}

/* ---- pub/sub ---- */
const subs = new Map();
export function on(topic, fn) {
  if (!subs.has(topic)) subs.set(topic, []);
  subs.get(topic).push(fn);
}
export function emit(...topics) {
  for (const t of topics) for (const fn of subs.get(t) || []) fn();
}

/** Change view options and notify. */
export function set(patch, topic) {
  Object.assign(state, patch);
  persist();
  emit(topic);
}

/* ---- selection, colours, undo ---- */
const history = [];
export const canUndo = () => history.length > 0;

// A profile keeps its colour while selected, so a filter never repaints the others.
function assignSlots() {
  const { sel, slots } = state;
  for (const id of Object.keys(slots)) if (!sel.includes(id)) delete slots[id];
  const used = new Set(Object.values(slots));
  for (const id of sel) {
    if (id in slots) continue;
    let s = 1;
    while (used.has(s) && s <= SLOTS) s++;
    if (s <= SLOTS) {
      slots[id] = s;
      used.add(s);
    }
  }
}
assignSlots();

export function select(next) {
  history.push(state.sel.slice());
  if (history.length > 40) history.shift();
  state.sel = next.filter((id) => byId.has(id));
  assignSlots();
  persist();
  emit('sel');
}
export const toggle = (id) => select(state.sel.includes(id) ? state.sel.filter((x) => x !== id) : [...state.sel, id]);
export function undo() {
  if (!history.length) return;
  state.sel = history.pop();
  assignSlots();
  persist();
  emit('sel');
}

export const selected = () => state.sel.map((id) => byId.get(id)).filter(Boolean);
export const isSelected = (id) => state.sel.includes(id);
export const color = (id) => (state.slots[id] ? `var(--s${state.slots[id]})` : 'var(--s0)');
