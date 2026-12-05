// Unit cubes, shared by the Measurement pages (Mathematics, Chapter 8).
//
// createCubeBoard(): a board of cubes that snap face to face and can't float.
// Tap the board or a cube's face to add one; with the Take away tool, tap a
// cube to remove it, and anything it held up drops. Each layer has its own
// color.
//
// Drawings: isoSvg() draws cubes the book's way, on isometric dot paper;
// views() and viewSvg() give a solid's top, front, and side views on squared
// paper. shapeKey() says whether two solids are the same, however turned.
//
// Directions match the book's pictures: the camera looks from the front
// right, so the front view looks along -z, and the side view (from the right)
// along -x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// One color per layer, bottom up (the same as --teal, --yellow, and so on in css/style.css).
export const LAYERS = [
  { hex: 0x22e2cc, css: 'teal' },
  { hex: 0xffd75e, css: 'yellow' },
  { hex: 0xff9bb5, css: 'pink' },
  { hex: 0x8de8a8, css: 'green' },
  { hex: 0xc49bff, css: 'purple' },
  { hex: 0xffb978, css: 'orange' },
];

export const key = (x, y, z) => `${x},${y},${z}`;

// ---------- The same solid, however it's turned or moved ----------

// The 24 ways to turn a solid in your hands (lay it down, stand it up, flip
// it over): each axis goes to another, with a sign, and nothing is mirrored.
const TURNS = [];
for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]) {
  const even = (j - i + 3) % 3 === 1; // the first three keep their handedness
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      const sz = sx * sy * (even ? 1 : -1);
      TURNS.push((c) => [sx * c[i], sy * c[j], sz * c[k]]);
    }
  }
}

// A key for a set of cells: the same for the same solid, however it's turned or moved.
export function shapeKey(cells, mirror = false) {
  let best = null;
  for (const turn of TURNS) {
    const turned = cells.map(([x, y, z]) => turn([mirror ? -x : x, y, z]));
    const min = [0, 1, 2].map((k) => Math.min(...turned.map((c) => c[k])));
    const k = turned.map((c) => c.map((v, n) => v - min[n]).join(',')).sort().join(' ');
    if (best === null || k < best) best = k;
  }
  return best;
}

// ---------- Isometric drawings ----------

export function shadeOf(hex, amount) {
  const c = new THREE.Color(hex);
  return `#${(amount > 0 ? c.lerp(new THREE.Color(0xffffff), amount) : c.multiplyScalar(1 + amount)).getHexString()}`;
}

const COS = Math.cos(Math.PI / 6);
export const isoPoint = (x, y, z) => [(x - z) * COS, (x + z) * 0.5 - y];

// color: one hex for every cube, or (cell) => hex. dots: draw the dot paper
// behind, with `pad` dots to spare on every side.
export function isoSvg(cells, color, { dots = false, pad = 0.15, empty = null } = {}) {
  const colorOf = typeof color === 'function' ? color : () => color;
  const poly = (pts, fill) => `<polygon points="${pts.map((p) => isoPoint(...p).map((v) => v.toFixed(3)).join(',')).join(' ')}" fill="${fill}"/>`;
  // Far cubes first, so nearer ones paint over them.
  const sorted = [...cells].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const xs = [];
  const ys = [];
  const shapes = sorted.map((cell) => {
    const [x, y, z] = cell;
    const hex = colorOf(cell);
    for (const p of [[x, y + 1, z], [x + 1, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x, y + 1, z + 1], [x + 1, y + 1, z]]) {
      const [sx, sy] = isoPoint(...p);
      xs.push(sx);
      ys.push(sy);
    }
    return poly([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], shadeOf(hex, 0.35))
      + poly([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], shadeOf(hex, 0))
      + poly([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], shadeOf(hex, -0.25));
  }).join('');
  if (!xs.length) {
    if (!empty) return '';
    xs.push(...empty.xs);
    ys.push(...empty.ys);
  }
  const [x0, y0] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  const [w, h] = [Math.max(...xs) - x0 + pad, Math.max(...ys) - y0 + pad];
  let paper = '';
  if (dots) {
    // Dots where cube corners can land: every half-step across, every step down, staggered.
    for (let u = Math.floor(x0 / COS) - 1; u * COS <= x0 + w; u++) {
      for (let v = Math.floor(y0) - 1; v <= y0 + h; v++) {
        const sy = v + (Math.abs(u) % 2) * 0.5;
        const sx = u * COS;
        if (sx >= x0 && sx <= x0 + w && sy >= y0 && sy <= y0 + h) paper += `<circle cx="${sx.toFixed(3)}" cy="${sy.toFixed(3)}" r=".06"/>`;
      }
    }
  }
  return `<svg class="cubes-iso" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true">`
    + `<g class="cubes-dots">${paper}</g>${shapes}</svg>`;
}

// ---------- Top, front, and side views ----------

// Each view is a set of "column,row" squares, row 0 at the top of the picture.
// The board is `size` across and `tall` high.
export function views(cells, size, tall) {
  const top = new Set();
  const front = new Set();
  const side = new Set();
  for (const [x, y, z] of cells) {
    top.add(`${x},${z}`); // the front edge of the board at the bottom
    front.add(`${x},${tall - 1 - y}`);
    side.add(`${size - 1 - z},${tall - 1 - y}`); // from the right: the front is on the left
  }
  return { top, front, side };
}

export const sameView = (a, b) => a.size === b.size && [...a].every((s) => b.has(s));

export function viewSvg(squares, cols, rows) {
  let out = '';
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      out += `<rect x="${c}" y="${r}" width="1" height="1" class="${squares.has(`${c},${r}`) ? 'on' : ''}"/>`;
    }
  }
  return `<svg class="cubes-view" viewBox="-0.1 -0.1 ${cols + 0.2} ${rows + 0.2}" aria-hidden="true">${out}</svg>`;
}

// ---------- The board ----------

export function createCubeBoard({
  stage,
  elix,
  size = 6,
  tall = 6,
  blockers = [], // things on the stage that aren't for building (tapping them does nothing here)
  canAdd = () => true, // () => true, or a line for Elix saying why not
  onPlace = () => {},
  onRemove = () => {}, // (fell) => {}
  onChange = () => {},
}) {
  const { scene, camera } = stage;
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(size + 0.4, 0.3, size + 0.4, 2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xe8c387, roughness: 0.8 }),
  );
  board.position.y = -0.15;
  scene.add(board);
  const grid = new THREE.GridHelper(size, size, 0x8a6a40, 0x8a6a40);
  grid.position.y = 0.005;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  const cubeGeometry = new RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.07);
  const materials = LAYERS.map((l) => new THREE.MeshStandardMaterial({ color: l.hex, roughness: 0.4 }));
  const world = (x, y, z) => new THREE.Vector3(x - size / 2 + 0.5, y + 0.5, z - size / 2 + 0.5);
  const cubes = new Map(); // "x,y,z" → { cell: [x, y, z], mesh }
  let tool = 'add';

  function addCube(x, y, z) {
    const mesh = new THREE.Mesh(cubeGeometry, materials[y]);
    mesh.position.copy(world(x, y, z));
    mesh.scale.setScalar(0.01);
    mesh.userData.cube = true;
    scene.add(mesh);
    cubes.set(key(x, y, z), { cell: [x, y, z], mesh });
  }

  function removeCube(k) {
    scene.remove(cubes.get(k).mesh);
    cubes.delete(k);
  }

  // Cubes can't float: anything not joined, face to face, to a cube on the
  // board drops until it lands.
  function settle() {
    let fell = false;
    for (;;) {
      const held = new Set();
      const queue = [...cubes.keys()].filter((k) => cubes.get(k).cell[1] === 0);
      queue.forEach((k) => held.add(k));
      while (queue.length) {
        const [x, y, z] = cubes.get(queue.pop()).cell;
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          const n = key(x + dx, y + dy, z + dz);
          if (cubes.has(n) && !held.has(n)) { held.add(n); queue.push(n); }
        }
      }
      const loose = [...cubes.entries()].filter(([k]) => !held.has(k)).sort((a, b) => a[1].cell[1] - b[1].cell[1]);
      if (!loose.length) break;
      for (const [k, c] of loose) {
        const [x, y, z] = c.cell;
        if (y === 0 || cubes.has(key(x, y - 1, z))) continue;
        cubes.delete(k);
        c.cell = [x, y - 1, z];
        cubes.set(key(x, y - 1, z), c);
        fell = true;
      }
    }
    // Recolor by layer, now that cubes may have moved.
    cubes.forEach((c) => { c.mesh.material = materials[c.cell[1]]; });
    return fell;
  }

  // Grow in, and slide down after a fall.
  stage.onFrame((dt) => {
    const t = Math.min(1, dt * 12);
    cubes.forEach((c) => {
      c.mesh.scale.setScalar(THREE.MathUtils.lerp(c.mesh.scale.x, 1, t));
      c.mesh.position.lerp(world(...c.cell), t);
    });
  });

  function place(x, y, z) {
    if (y < 0) return;
    if (x < 0 || z < 0 || x >= size || z >= size) {
      elix.say('That’s the edge of the board. Build inside the grid!', { mood: 'oops', ms: 2500 });
      return;
    }
    if (y >= tall) {
      elix.say('That’s as tall as it goes!', { mood: 'oops', ms: 2500 });
      return;
    }
    const ok = canAdd();
    if (ok !== true) {
      elix.say(ok, { mood: 'oops', ms: 3500 });
      return;
    }
    addCube(x, y, z);
    settle();
    onPlace();
    onChange();
  }

  function takeAway(k) {
    removeCube(k);
    onRemove(settle());
    onChange();
  }

  // ---------- Tapping ----------

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downAt = null;
  const canvas = stage.renderer.domElement;

  canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    // A drag turns the camera; only a tap builds.
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const shown = blockers.filter((b) => b.visible);
    const hit = raycaster.intersectObjects([board, ...shown, ...[...cubes.values()].map((c) => c.mesh)], true)[0];
    if (!hit) return;
    for (let o = hit.object; o; o = o.parent) if (shown.includes(o)) return;
    if (hit.object.userData.cube) {
      const entry = [...cubes.entries()].find(([, c]) => c.mesh === hit.object);
      if (tool === 'remove') {
        takeAway(entry[0]);
        return;
      }
      // The face that was tapped: its strongest direction (the corners are rounded).
      const n = hit.face.normal;
      const axis = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      const k = axis.indexOf(Math.max(...axis));
      const step = [0, 0, 0];
      step[k] = Math.sign([n.x, n.y, n.z][k]);
      const [x, y, z] = entry[1].cell;
      place(x + step[0], y + step[1], z + step[2]);
      return;
    }
    if (tool === 'remove') {
      elix.say('Tap a cube to take it away.', { ms: 2500, important: false });
      return;
    }
    // The board: the bottom of that square, or the top of its stack.
    const x = Math.floor(hit.point.x + size / 2);
    const z = Math.floor(hit.point.z + size / 2);
    if (x < 0 || z < 0 || x >= size || z >= size) return;
    let y = 0;
    while (cubes.has(key(x, y, z))) y++;
    place(x, y, z);
  });

  return {
    board,
    cells: () => [...cubes.values()].map((c) => c.cell),
    get count() { return cubes.size; },
    has: (x, y, z) => cubes.has(key(x, y, z)),
    setTool(t) { tool = t; },
    clear() {
      [...cubes.keys()].forEach(removeCube);
      onChange();
    },
    // Put a whole solid on the board, in the middle.
    load(cells) {
      [...cubes.keys()].forEach(removeCube);
      const w = Math.max(...cells.map((c) => c[0])) + 1;
      const d = Math.max(...cells.map((c) => c[2])) + 1;
      const ox = Math.floor((size - w) / 2);
      const oz = Math.floor((size - d) / 2);
      cells.forEach(([x, y, z]) => addCube(x + ox, y, z + oz));
      settle();
      onChange();
    },
  };
}
