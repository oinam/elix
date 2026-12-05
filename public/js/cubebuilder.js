import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, makeLabel } from './scene.js';
import { createExplorer, bindToggle } from './explorer.js';

// Cube builder (Measurement, Chapter 8, Lesson 1: Volume of a Solid).
// A 6 × 6 board of unit cubes. Tap the board or a cube's face to add a cube
// there; switch to Take away and tap one to remove it. Cubes snap face to
// face and can't float: take one out from under another and the ones above
// drop. Each layer has its own color, and the panel adds the layers up
// (4 + 2 = 6 cubic units), so counting by layers is there to see.
//
// The Singapore steps are side by side: the cubes (concrete), the book's
// solids drawn on isometric dots (pictorial), and the sum (abstract).

const PARTS = {
  face: { name: 'Face', text: 'A flat side of the cube. A cube has 6 faces, and every one is the same square.' },
  edge: { name: 'Edge', text: 'Where two faces meet. A cube has 12 edges, all the same length. On a unit cube, each edge is 1 unit long.' },
  corner: { name: 'Corner (vertex)', text: 'Where three edges meet, in a point. A cube has 8 corners.' },
};

const SIZE = 6; // the board, in cubes
const TALL = 6; // how high a stack can go

// One color per layer, bottom up (the same as --teal, --yellow, and so on in css/style.css).
const LAYERS = [
  { hex: 0x22e2cc, css: 'teal' },
  { hex: 0xffd75e, css: 'yellow' },
  { hex: 0xff9bb5, css: 'pink' },
  { hex: 0x8de8a8, css: 'green' },
  { hex: 0xc49bff, css: 'purple' },
  { hex: 0xffb978, css: 'orange' },
];

// The solids to copy, as [x, y, z] cells. Volumes 4, 6, 7, and 5, and no
// cube hides behind the others in the drawing.
const SOLIDS = {
  A: { color: 0xf0a07a, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 1]] },
  B: { color: 0xffd75e, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [0, 1, 0], [3, 1, 0]] },
  C: { color: 0x52c7e8, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 1], [0, 0, 2], [2, 1, 0], [2, 2, 0]] },
  D: { color: 0x7ed36f, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0], [2, 1, 0]] },
};

const units = (n) => `${n} cubic unit${n === 1 ? '' : 's'}`;

// ---------- Shapes: the same solid, however it's turned or moved ----------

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
function shapeKey(cells, mirror = false) {
  let best = null;
  for (const turn of TURNS) {
    const turned = cells.map(([x, y, z]) => turn([mirror ? -x : x, y, z]));
    const min = [0, 1, 2].map((k) => Math.min(...turned.map((c) => c[k])));
    const key = turned.map((c) => c.map((v, k) => v - min[k]).join(',')).sort().join(' ');
    if (best === null || key < best) best = key;
  }
  return best;
}

// ---------- Isometric drawings (the book's way of drawing solids) ----------

function shadeOf(hex, amount) {
  const c = new THREE.Color(hex);
  return `#${(amount > 0 ? c.lerp(new THREE.Color(0xffffff), amount) : c.multiplyScalar(1 + amount)).getHexString()}`;
}

function isoSvg(cells, hex) {
  const C = Math.cos(Math.PI / 6);
  const at = (x, y, z) => [(x - z) * C, (x + z) * 0.5 - y];
  const poly = (pts, fill) => `<polygon points="${pts.map((p) => at(...p).map((v) => v.toFixed(3)).join(',')).join(' ')}" fill="${fill}"/>`;
  const top = shadeOf(hex, 0.35);
  const right = shadeOf(hex, 0);
  const left = shadeOf(hex, -0.25);
  // Far cubes first, so nearer ones paint over them.
  const sorted = [...cells].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const xs = [];
  const ys = [];
  const shapes = sorted.map(([x, y, z]) => {
    for (const p of [[x, y + 1, z], [x + 1, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x, y + 1, z + 1], [x + 1, y + 1, z]]) {
      const [sx, sy] = at(...p);
      xs.push(sx);
      ys.push(sy);
    }
    return poly([[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], top)
      + poly([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], right)
      + poly([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], left);
  }).join('');
  const pad = 0.15;
  const [x0, y0] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  const [w, h] = [Math.max(...xs) - x0 + pad, Math.max(...ys) - y0 + pad];
  return `<svg class="cubebuilder-iso" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true">${shapes}</svg>`;
}

// ---------- Stage ----------

const stageEl = document.getElementById('stage');
const stage = createStage(stageEl);
const { scene, camera, controls } = stage;
stage.autoShadows(7);
scene.fog.near = 22;
scene.fog.far = 40;

const explorer = createExplorer({
  topic: 'cubebuilder',
  parts: PARTS,
  stage,
  stageEl,
  skins: [],
  greeting: 'Let’s build with cubes! Each cube is 1 cubic unit. Tap the board to add one.',
  allPartsLine: 'Faces, edges, and corners: you know every part of a cube!',
});
const { elix, complete, tagPart, addLabel } = explorer;

// The board: a wooden tray with a grid, one square per cube.
const board = new THREE.Mesh(
  new RoundedBoxGeometry(SIZE + 0.4, 0.3, SIZE + 0.4, 2, 0.1),
  new THREE.MeshStandardMaterial({ color: 0xe8c387, roughness: 0.8 }),
);
board.position.y = -0.15;
scene.add(board);
const grid = new THREE.GridHelper(SIZE, SIZE, 0x8a6a40, 0x8a6a40);
grid.position.y = 0.005;
grid.material.transparent = true;
grid.material.opacity = 0.55;
scene.add(grid);

const cubeGeometry = new RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.07);
const layerMaterials = LAYERS.map((l) => new THREE.MeshStandardMaterial({ color: l.hex, roughness: 0.4 }));
const world = (x, y, z) => new THREE.Vector3(x - SIZE / 2 + 0.5, y + 0.5, z - SIZE / 2 + 0.5);

// A unit cube up close, beside the board, to learn its parts.
const bigCube = new THREE.Group();
{
  const S = 1.6;
  bigCube.position.set(-SIZE / 2 - 0.6, S / 2 + 0.25, -SIZE / 2 - 1.9);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(S, S, S),
    new THREE.MeshStandardMaterial({ color: 0x9ccfff, roughness: 0.35 }),
  );
  bigCube.add(tagPart(body, 'face'));
  const ink = new THREE.MeshStandardMaterial({ color: 0x22303d, roughness: 0.5 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const h = S / 2;
  // 12 edges: 4 along each axis. A thick, unseen sleeve makes each one easy to tap.
  for (const axis of ['x', 'y', 'z']) {
    for (const a of [-h, h]) {
      for (const b of [-h, h]) {
        const edge = new THREE.Group();
        edge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, S, 8), ink));
        edge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, S * 0.8, 8), hidden));
        if (axis === 'x') { edge.rotation.z = Math.PI / 2; edge.position.set(0, a, b); }
        if (axis === 'y') edge.position.set(a, 0, b);
        if (axis === 'z') { edge.rotation.x = Math.PI / 2; edge.position.set(a, b, 0); }
        bigCube.add(tagPart(edge, 'edge'));
      }
    }
  }
  // 8 corners.
  for (const x of [-h, h]) {
    for (const y of [-h, h]) {
      for (const z of [-h, h]) {
        const corner = new THREE.Group();
        corner.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), ink));
        corner.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), hidden));
        corner.position.set(x, y, z);
        bigCube.add(tagPart(corner, 'corner'));
      }
    }
  }
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.2, 0.25, 32),
    new THREE.MeshStandardMaterial({ color: 0xe8c387, roughness: 0.8 }),
  );
  stand.position.y = -h - 0.125;
  bigCube.add(stand);
  const caption = makeLabel('A unit cube, up close');
  caption.position.set(0, -h - 0.75, 0.4);
  bigCube.add(caption);
  addLabel('face', bigCube, new THREE.Vector3(0, 0, h + 0.05));
  addLabel('edge', bigCube, new THREE.Vector3(h, h + 0.15, 0));
  addLabel('corner', bigCube, new THREE.Vector3(h + 0.15, h + 0.15, h));
  scene.add(bigCube);
}

// ---------- The cubes ----------

const cubes = new Map(); // "x,y,z" → { cell: [x, y, z], mesh }
const key = (x, y, z) => `${x},${y},${z}`;
const cellsNow = () => [...cubes.values()].map((c) => c.cell);
let sixOnly = false;
let tool = 'add';
let fellOnce = false;
let removedOnce = false;
let placedOnce = false;

function addCube(x, y, z) {
  const mesh = new THREE.Mesh(cubeGeometry, layerMaterials[y]);
  mesh.position.copy(world(x, y, z));
  mesh.scale.setScalar(0.01);
  mesh.userData.cube = true;
  scene.add(mesh);
  cubes.set(key(x, y, z), { cell: [x, y, z], mesh });
}

function removeCube(k) {
  const c = cubes.get(k);
  scene.remove(c.mesh);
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
  cubes.forEach((c) => { c.mesh.material = layerMaterials[c.cell[1]]; });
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

function clearBoard() {
  [...cubes.keys()].forEach(removeCube);
}

// ---------- Tapping the board ----------

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
const canvas = stage.renderer.domElement;

canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
  const rect = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects([board, bigCube, ...[...cubes.values()].map((c) => c.mesh)], true)[0];
  if (!hit || hit.object.userData.part || hit.object.parent?.userData.part) return; // the big cube teaches; it isn't for building
  if (hit.object.userData.cube) {
    const entry = [...cubes.entries()].find(([, c]) => c.mesh === hit.object);
    if (tool === 'remove') takeAway(entry[0]);
    else {
      // The face that was tapped: its strongest direction.
      const n = hit.face.normal;
      const axis = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      const k = axis.indexOf(Math.max(...axis));
      const step = [0, 0, 0];
      step[k] = Math.sign([n.x, n.y, n.z][k]);
      const [x, y, z] = entry[1].cell;
      place(x + step[0], y + step[1], z + step[2]);
    }
    return;
  }
  if (tool === 'remove') {
    elix.say('Tap a cube to take it away.', { ms: 2500, important: false });
    return;
  }
  // The board: the bottom of that square, or the top of its stack.
  const x = Math.floor(hit.point.x + SIZE / 2);
  const z = Math.floor(hit.point.z + SIZE / 2);
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return;
  let y = 0;
  while (cubes.has(key(x, y, z))) y++;
  place(x, y, z);
});

function place(x, y, z) {
  if (y < 0) return;
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) {
    elix.say('That’s the edge of the board. Build inside the grid!', { mood: 'oops', ms: 2500 });
    return;
  }
  if (y >= TALL) {
    elix.say('That’s as tall as it goes. Six cubes high!', { mood: 'oops', ms: 2500 });
    return;
  }
  if (sixOnly && cubes.size >= 6) {
    elix.say('All 6 cubes are on the board. Take one away to move it.', { mood: 'oops', ms: 3500 });
    return;
  }
  addCube(x, y, z);
  settle();
  if (!placedOnce) {
    placedOnce = true;
    elix.say('One cube takes up 1 cubic unit of space!', { ms: 3000 });
  }
  changed();
}

function takeAway(k) {
  removeCube(k);
  const fell = settle();
  if (fell && !fellOnce) {
    fellOnce = true;
    elix.say('Whee! Cubes can’t float, so the ones on top dropped down.', { mood: 'wow', ms: 4000 });
  } else if (!removedOnce) {
    removedOnce = true;
    elix.say('One cube fewer, so 1 cubic unit less.', { ms: 3000 });
  }
  changed();
}

// ---------- After every change: count, layers, and checks ----------

const counterEl = document.getElementById('volume');
const layersEl = document.getElementById('layers');
const solved = new Set();
const sixShapes = new Set();

function changed() {
  const n = cubes.size;
  counterEl.textContent = `🧊 ${units(n)}`;

  // Layer by layer, bottom up.
  const perLayer = [];
  cubes.forEach((c) => { perLayer[c.cell[1]] = (perLayer[c.cell[1]] ?? 0) + 1; });
  const counts = [...perLayer].map((v) => v ?? 0);
  layersEl.innerHTML = n
    ? `${counts.map((v, i) => `<span class="cubebuilder-swatch" style="--swatch: var(--${LAYERS[i].css})">${v}</span>`).join(' + ')} = <b>${units(n)}</b>`
    : 'No cubes yet. Tap the board!';
  document.getElementById('six-left').textContent = sixOnly ? `${6 - n} left in the box` : '';

  if (n >= 10 && !sixOnly && complete('build')) {
    elix.say(`${n} cubes, so the volume is ${units(n)}. Count the layers to check!`, { mood: 'wow', ms: 5000 });
  }
  const tower = [...cubes.values()].some(({ cell: [x, y, z] }) => y === 4 && [0, 1, 2, 3].every((i) => cubes.has(key(x, i, z))));
  if (tower && complete('tower')) {
    elix.say('A tower 5 cubes tall! That’s 5 cubic units in one stack.', { mood: 'wow', ms: 5000 });
  }

  // Did she build one of the book's solids?
  const here = shapeKey(cellsNow());
  const mirrored = shapeKey(cellsNow(), true);
  for (const [name, solid] of Object.entries(SOLIDS)) {
    if (here === shapeKey(solid.cells)) {
      const isNew = !solved.has(name);
      solved.add(name);
      markSolved(name);
      if (isNew) {
        elix.say(`That’s Solid ${name}! It has ${solid.cells.length} cubes, so its volume is ${units(solid.cells.length)}.`, { mood: 'wow', ms: 5000 });
        document.getElementById('explain').hidden = false;
      }
      if (solved.size === 4 && complete('copy')) {
        setTimeout(() => elix.say('All four solids built! Now line them up by volume.', { ms: 4500 }), 5000);
      }
      return;
    }
    if (mirrored === shapeKey(solid.cells) && here !== mirrored && cubes.size === solid.cells.length) {
      elix.say(`So close! That’s Solid ${name} in a mirror. Look at which way it turns.`, { mood: 'oops', ms: 4500 });
      return;
    }
  }

  // Same 6 cubes, a new shape?
  if (sixOnly && n === 6) {
    if (sixShapes.has(here)) {
      elix.say('That shape again, just turned around. Try a new one!', { ms: 3500 });
    } else {
      sixShapes.add(here);
      renderSix();
      if (sixShapes.size >= 3 && complete('same')) {
        elix.say('Three shapes, and every one is 6 cubic units. Volume is how many cubes, not what shape!', { mood: 'wow', ms: 6500 });
      } else {
        elix.say('A new shape, and the volume is still 6 cubic units!', { mood: 'wow', ms: 4000 });
      }
    }
  }
}

// ---------- Build tools ----------

document.querySelectorAll('[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    tool = btn.dataset.tool;
    document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    document.getElementById('hint').textContent = tool === 'add'
      ? 'Tap the board or a cube to add one · Drag to turn'
      : 'Tap a cube to take it away · Drag to turn';
  });
});

document.getElementById('clear').addEventListener('click', () => {
  clearBoard();
  changed();
  elix.say(sixOnly ? 'All 6 cubes are back in the box.' : 'A clean board. Build something new!', { ms: 2500, important: false });
});

// ---------- Same cubes, new shape ----------

function renderSix() {
  document.getElementById('six-count').textContent = `Shapes made: ${Math.min(sixShapes.size, 3)} of 3`;
}

bindToggle('six', (on) => {
  sixOnly = on;
  clearBoard();
  changed();
  renderSix();
  document.getElementById('six-count').hidden = !on;
  if (on) elix.say('Here are 6 cubes. Make a shape, then take it apart and make a different one!', { ms: 5000 });
});

// ---------- The book's solids, drawn on dots ----------

for (const [name, solid] of Object.entries(SOLIDS)) {
  document.querySelectorAll(`[data-solid="${name}"]`).forEach((el) => {
    el.insertAdjacentHTML('afterbegin', isoSvg(solid.cells, solid.color));
  });
}

function markSolved(name) {
  document.querySelector(`[data-copy="${name}"]`)?.classList.add('solved');
}

// Line them up: the shelf only takes the biggest one left.
const order = Object.entries(SOLIDS).sort((a, b) => b[1].cells.length - a[1].cells.length).map(([name]) => name);
let shelved = [];
const shelfEl = document.getElementById('shelf');

function renderShelf() {
  shelfEl.textContent = shelved.length
    ? shelved.map((n) => `${n} (${SOLIDS[n].cells.length})`).join('  >  ')
    : 'Tap the solid with the greatest volume first.';
  document.querySelectorAll('[data-order]').forEach((b) => { b.disabled = shelved.includes(b.dataset.order); });
}

document.querySelectorAll('[data-order]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.order;
    if (name !== order[shelved.length]) {
      elix.say('Not that one yet. Count the cubes: which one left has the most?', { mood: 'oops', ms: 4000 });
      return;
    }
    shelved.push(name);
    renderShelf();
    if (shelved.length === order.length) {
      complete('order');
      elix.say(`${order.join(', ')}: from the greatest volume to the least!`, { mood: 'wow', ms: 5000 });
      setTimeout(() => { shelved = []; renderShelf(); }, 6000);
    }
  });
});

// ---------- How did you know? (Singapore: explain your thinking) ----------

const EXPLAIN = {
  one: 'Counting one by one always works. Watch out for cubes hiding at the back!',
  layers: 'Smart! Count one layer, then add the next. Mathematicians love that trick.',
  knew: 'Great! Now say how to a friend. Explaining it makes it stick.',
};
document.querySelectorAll('[data-explain]').forEach((btn) => {
  btn.addEventListener('click', () => {
    elix.say(EXPLAIN[btn.dataset.explain], { ms: 5000 });
    complete('explain');
  });
});

// ---------- Which takes up more space? ----------

const PAIRS = [
  { a: '🍉 Watermelon', b: '🍊 Orange', right: 'a', line: 'Yes! The watermelon takes up more space in the fridge. It has a greater volume.' },
  { a: '🎾 Tennis ball', b: '🎈 Balloon', right: 'b', line: 'Right! A blown-up balloon takes up more space than a tennis ball.' },
  { a: '📦 Shoe box', b: '🫙 Jam jar', right: 'a', line: 'Yes! The shoe box has the greater volume.' },
  { a: '🥫 Juice can', b: '⚽ Soccer ball', right: 'b', line: 'Right! The soccer ball takes up more space.' },
];
let pair = 0;
const pairButtons = [...document.querySelectorAll('[data-pick]')];

function showPair() {
  const p = PAIRS[pair % PAIRS.length];
  pairButtons[0].textContent = p.a;
  pairButtons[1].textContent = p.b;
  document.getElementById('space-count').textContent = `${Math.min(pair, PAIRS.length)} of ${PAIRS.length}`;
}

pairButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PAIRS[pair % PAIRS.length];
    if (btn.dataset.pick !== p.right) {
      elix.say('Hmm, picture both in the fridge. Which one needs more room?', { mood: 'oops', ms: 3500 });
      return;
    }
    elix.say(p.line, { ms: 4000 });
    pair++;
    if (pair === PAIRS.length && complete('space')) {
      setTimeout(() => elix.say('The space a thing takes up is its volume!', { mood: 'wow', ms: 4500 }), 4000);
    }
    showPair();
  });
});

// ---------- Camera ----------

// A phone held upright gets a wider lens (js/scene.js), so it comes a little closer.
function aimCamera() {
  controls.target.set(-0.3, 0.6, -1.2);
  camera.position.set(6.2, 7.6, 9.2).multiplyScalar(camera.aspect < 1 ? 0.8 : 1).add(controls.target);
  controls.update();
}
document.getElementById('reset').addEventListener('click', aimCamera);
aimCamera();

showPair();
renderShelf();
renderSix();
changed();
