// Resolve CSS colour expressions (var(), light-dark()) to rgb for canvas and WebGL.
let probe;
export function cssColor(value) {
  if (!probe) {
    probe = document.createElement('i');
    probe.style.display = 'none';
    document.body.append(probe);
  }
  probe.style.color = value;
  return getComputedStyle(probe).color;
}

export const rgb = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
