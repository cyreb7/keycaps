// Row naming. R1 is the number row and R4 the bottom row; R0 is a separately
// moulded function row and R5 a separately moulded space-bar row.

export const ROWS = ['R1', 'R2', 'R3', 'R4'];
export const ALL_ROWS = ['R0', 'R1', 'R2', 'R3', 'R4', 'R5'];
export const PITCH = 19.05; // mm between key centres

const NAMES = { R0: 'F row', R5: 'Space row' };
export const rowName = (k) => NAMES[k] || k;
