// 3D model of the selected profiles. three.js is loaded on demand so the
// rest of the page draws first.

import { centreH, dishZ, roundRectOutline } from '../lib/geometry.js';
import { cssColor } from '../lib/color.js';
import { PITCH } from '../lib/rows.js';
import { $ } from '../lib/util.js';
import { state, selected, color, on, set } from '../store.js';
import { shownRows } from './side.js';

let THREE;
let OrbitControls;
const V = { ok: false, labels: [] };

const WALL_RINGS = 8;
const CAP_RINGS = 14;
const CORNER_PTS = 10;

/** Build one keycap: walls lofted from base to top, then a dished top cap. */
export function keyGeometry(p, row) {
  const h = centreH(p, row);
  const a = (p.ang[row] * Math.PI) / 180;
  const ca = Math.cos(a);
  const B = roundRectOutline(p.bw / 2, p.bd / 2, 1.6, CORNER_PTS);
  const T = roundRectOutline(p.tw / 2, p.td / 2, p.rad, CORNER_PTS);
  const M = B.length;
  // 2D (x left–right, y back− / front+); positive tilt lowers the front
  const topY = (x, y) => h - y * Math.tan(a) + dishZ(p, x / (p.tw / 2), y / (p.td / 2));
  const pos = [];
  const idx = [];
  const quads = (base, rings, flip) => {
    for (let k = 0; k < rings; k++)
      for (let j = 0; j < M; j++) {
        const a0 = base + k * M + j;
        const a1 = base + k * M + ((j + 1) % M);
        const b0 = a0 + M;
        const b1 = a1 + M;
        if (flip) idx.push(a0, a1, b0, a1, b1, b0);
        else idx.push(a0, b0, a1, a1, b0, b1);
      }
  };

  for (let k = 0; k <= WALL_RINGS; k++) {
    const t = k / WALL_RINGS;
    const e = t ** 1.12; // nearly straight wall with a faint bulge
    for (let j = 0; j < M; j++) {
      const [bx, by] = B[j];
      const [tx, ty] = T[j];
      pos.push(bx + (tx - bx) * e, topY(tx, ty) * t, by + (ty * ca - by) * e);
    }
  }
  quads(0, WALL_RINGS, false);

  // top cap: rings shrinking to the centre, separate vertices for a crisp edge
  const base = pos.length / 3;
  for (let k = 0; k <= CAP_RINGS; k++) {
    const sc = 1 - k / CAP_RINGS;
    for (let j = 0; j < M; j++) {
      const x = T[j][0] * sc;
      const y = T[j][1] * sc;
      pos.push(x, topY(x, y), y * ca);
    }
  }
  quads(base, CAP_RINGS, false);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function draw() {
  if (!V.ok) return;
  V.renderer.render(V.scene, V.camera);
  const w = V.box.clientWidth;
  const h = V.box.clientHeight;
  for (const l of V.labels) {
    const v = l.at.clone().project(V.camera);
    l.el.style.left = ((v.x + 1) / 2) * w + 'px';
    l.el.style.top = ((1 - v.y) / 2) * h + 'px';
    l.el.style.display = v.z < 1 ? '' : 'none';
  }
}

function clear() {
  for (const m of [...V.group.children]) {
    V.group.remove(m);
    m.geometry?.dispose();
  }
  V.materials?.forEach((m) => m.dispose());
  V.materials = [];
  V.labels.forEach((l) => l.el.remove());
  V.labels = [];
}

function build(reframe) {
  if (!V.ok) return;
  clear();
  const list = selected();
  const rows = state.rows3 === 'home' ? ['R3'] : shownRows();
  const gap = 24;
  const n = list.length;
  list.forEach((p, i) => {
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(cssColor(color(p.id))), roughness: 0.55 });
    V.materials.push(mat);
    const x = (i - (n - 1) / 2) * gap;
    rows.forEach((r, j) => {
      if (p.rows[r] == null) return;
      const m = new THREE.Mesh(keyGeometry(p, r), mat);
      m.position.set(x, 0, (j - (rows.length - 1) / 2) * PITCH);
      V.group.add(m);
    });
    const el = document.createElement('span');
    el.className = 'lbl';
    el.textContent = p.name;
    V.box.append(el);
    V.labels.push({ el, at: new THREE.Vector3(x, 0, (rows.length / 2) * PITCH + 4) });
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cssColor('var(--panel2)')).multiplyScalar(0.5),
    roughness: 0.9,
  });
  V.materials.push(plateMat);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1, n) * gap + 12, 1.5, rows.length * PITCH + 10), plateMat);
  plate.position.y = -0.76;
  V.group.add(plate);

  if (reframe || !V.framed) {
    const w = Math.max(60, n * gap);
    const d = Math.max(w * 0.9, 110);
    V.camera.position.set(-w * 0.3, d * 0.75, d * 1.25);
    V.controls.target.set(0, 4, 0);
    V.controls.update();
    V.framed = true;
  }
  resize();
}

function resize() {
  const w = V.box.clientWidth;
  const h = V.box.clientHeight;
  V.renderer.setSize(w, h, false);
  V.camera.aspect = w / h;
  V.camera.updateProjectionMatrix();
  draw();
}

async function start() {
  const msg = $('#v3msg');
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js'));
  } catch {
    msg.textContent = 'The 3D viewer could not load. The other views work without it.';
    return;
  }
  try {
    V.box = $('#v3');
    V.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    V.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    V.box.prepend(V.renderer.domElement);
    msg.remove();
    V.scene = new THREE.Scene();
    V.camera = new THREE.PerspectiveCamera(35, 1, 1, 2000);
    V.scene.add(new THREE.HemisphereLight(0xffffff, 0x606878, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-60, 120, 80);
    V.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.7);
    fill.position.set(80, 40, -60);
    V.scene.add(fill);
    V.controls = new OrbitControls(V.camera, V.renderer.domElement);
    V.controls.enableDamping = true;
    V.controls.maxPolarAngle = Math.PI * 0.49;
    V.controls.minDistance = 30;
    V.controls.maxDistance = 900;
    V.group = new THREE.Group();
    V.scene.add(V.group);
    V.ok = true;

    const ro = new ResizeObserver(resize);
    ro.observe(V.box);
    const loop = () => {
      if (V.controls.update()) draw();
      requestAnimationFrame(loop);
    };
    V.controls.addEventListener('change', draw);
    loop();
    build(true);
  } catch {
    msg.textContent = 'WebGL is not available in this browser, so the 3D view is off.';
  }
}

function pressed() {
  $('#r3All').setAttribute('aria-pressed', state.rows3 === 'all');
  $('#r3Home').setAttribute('aria-pressed', state.rows3 === 'home');
}

export function initModel() {
  $('#r3All').onclick = () => set({ rows3: 'all' }, 'rows3');
  $('#r3Home').onclick = () => set({ rows3: 'home' }, 'rows3');
  on('sel', () => build(false));
  on('rows', () => build(false));
  on('theme', () => build(false));
  on('rows3', () => build(true));
  on('rows3', pressed);
  pressed();
  start();
}
