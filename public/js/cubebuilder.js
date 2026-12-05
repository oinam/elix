import * as THREE from 'three';
import { createStage, makeLabel } from './scene.js';
import { createExplorer, bindToggle } from './explorer.js';
import { LAYERS, shapeKey, isoSvg, createCubeBoard } from './cubes.js';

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

// The solids to copy, as [x, y, z] cells. Volumes 4, 6, 7, and 5, and no
// cube hides behind the others in the drawing.
const SOLIDS = {
  A: { color: 0xf0a07a, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 1]] },
  B: { color: 0xffd75e, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [0, 1, 0], [3, 1, 0]] },
  C: { color: 0x52c7e8, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 1], [0, 0, 2], [2, 1, 0], [2, 2, 0]] },
  D: { color: 0x7ed36f, cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0], [2, 1, 0]] },
};

const units = (n) => `${n} cubic unit${n === 1 ? '' : 's'}`;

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

let sixOnly = false;
let fellOnce = false;
let removedOnce = false;
let placedOnce = false;

const cubes = createCubeBoard({
  stage,
  elix,
  size: SIZE,
  tall: TALL,
  blockers: [bigCube],
  canAdd: () => !sixOnly || cubes.count < 6 || 'All 6 cubes are on the board. Take one away to move it.',
  onPlace() {
    if (placedOnce) return;
    placedOnce = true;
    elix.say('One cube takes up 1 cubic unit of space!', { ms: 3000 });
  },
  onRemove(fell) {
    if (fell && !fellOnce) {
      fellOnce = true;
      elix.say('Whee! Cubes can’t float, so the ones on top dropped down.', { mood: 'wow', ms: 4000 });
    } else if (!removedOnce) {
      removedOnce = true;
      elix.say('One cube fewer, so 1 cubic unit less.', { ms: 3000 });
    }
  },
  onChange: () => changed(),
});
const cellsNow = () => cubes.cells();

// ---------- After every change: count, layers, and checks ----------

const counterEl = document.getElementById('volume');
const layersEl = document.getElementById('layers');
const solved = new Set();
const sixShapes = new Set();

function changed() {
  const n = cubes.count;
  counterEl.textContent = `🧊 ${units(n)}`;

  // Layer by layer, bottom up.
  const perLayer = [];
  cellsNow().forEach(([, y]) => { perLayer[y] = (perLayer[y] ?? 0) + 1; });
  const counts = [...perLayer].map((v) => v ?? 0);
  layersEl.innerHTML = n
    ? `${counts.map((v, i) => `<span class="cubebuilder-swatch" style="--swatch: var(--${LAYERS[i].css})">${v}</span>`).join(' + ')} = <b>${units(n)}</b>`
    : 'No cubes yet. Tap the board!';
  document.getElementById('six-left').textContent = sixOnly ? `${6 - n} left in the box` : '';

  if (n >= 10 && !sixOnly && complete('build')) {
    elix.say(`${n} cubes, so the volume is ${units(n)}. Count the layers to check!`, { mood: 'wow', ms: 5000 });
  }
  const tower = cellsNow().some(([x, y, z]) => y === 4 && [0, 1, 2, 3].every((i) => cubes.has(x, i, z)));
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
    if (mirrored === shapeKey(solid.cells) && here !== mirrored && cubes.count === solid.cells.length) {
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
    cubes.setTool(btn.dataset.tool);
    document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    document.getElementById('hint').textContent = btn.dataset.tool === 'add'
      ? 'Tap the board or a cube to add one · Drag to turn'
      : 'Tap a cube to take it away · Drag to turn';
  });
});

document.getElementById('clear').addEventListener('click', () => {
  cubes.clear();
  elix.say(sixOnly ? 'All 6 cubes are back in the box.' : 'A clean board. Build something new!', { ms: 2500, important: false });
});

// ---------- Same cubes, new shape ----------

function renderSix() {
  document.getElementById('six-count').textContent = `Shapes made: ${Math.min(sixShapes.size, 3)} of 3`;
}

bindToggle('six', (on) => {
  sixOnly = on;
  cubes.clear();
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
