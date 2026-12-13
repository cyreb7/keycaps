// Small DOM and formatting helpers shared by every view.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text before it joins an HTML or SVG string. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** One decimal place, or an en dash for missing values. */
export const f1 = (v) => (v == null || Number.isNaN(+v) ? '–' : (+v).toFixed(1));

/** Parse a number, returning null for blanks and junk. */
export const num = (v) => (v === '' || v == null || Number.isNaN(+v) ? null : +v);

export const unique = (xs) => [...new Set(xs)];
