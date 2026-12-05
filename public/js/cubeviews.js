import * as THREE from 'three';
import { createStage, makeLabel } from './scene.js';
import { createExplorer } from './explorer.js';
import { LAYERS, shapeKey, isoSvg, isoPoint, views, sameView, viewSvg, createCubeBoard } from './cubes.js';

// Dot paper and views (Measurement, Chapter 8, Lesson 2: Drawing Cubes and
// Cuboids). Build on the board, and the panel draws it two ways as she
// builds: on isometric dot paper, and as its top, front, and side views on
// squared paper. Three red arrows (as in the book) fly the camera to each
// view, so she sees with her own eyes what the drawing shows.
//
// Then three puzzles: draw cubes and cuboids on dot paper (lines only go the
// three ways a cube's edges can), say which view is which, and build a solid
// from its three views.

const PARTS = {
  top: { name: 'Top view', text: 'What you see looking straight down from above. You see only the tops of the cubes, as squares.' },
  front: { name: 'Front view', text: 'What you see looking straight at the front. Cubes behind other cubes are hidden.' },
  side: { name: 'Side view', text: 'What you see looking straight at the side, from the right. Like every view, it’s flat: it shows shape, not how deep.' },
};

const SIZE = 5;
const TALL = 5;

// ---------- Stage ----------

const stageEl = document.getElementById('stage');
const stage = createStage(stageEl);
const { scene, camera, controls } = stage;
stage.autoShadows(6);
scene.fog.near = 60;
scene.fog.far = 90;
controls.maxDistance = 60;

const looked = new Set();
const explorer = createExplorer({
  topic: 'cubeviews',
  parts: PARTS,
  stage,
  stageEl,
  skins: [],
  greeting: 'Build a solid, and watch it drawn on dot paper. Tap a red arrow to look from there!',
  allPartsLine: 'Top, front, and side: three ways to see one solid!',
  onPart: (k) => look(k),
});
const { elix, complete, tagPart } = explorer;

// The book's red arrows, one for each view.
const arrows = new THREE.Group();
{
  const red = new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.4 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const make = (k, position, direction, text) => {
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 12), red);
    shaft.position.y = 0.6;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 16), red);
    head.rotation.x = Math.PI;
    head.position.y = -0.1;
    const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 8), hidden);
    grab.position.y = 0.5;
    arrow.add(shaft, head, grab);
    // Point the arrow's tip (its -y) along the direction it looks.
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction.clone().normalize());
    arrow.position.copy(position);
    const label = makeLabel(text);
    label.position.set(0, 1.6, 0);
    arrow.add(label);
    arrows.add(tagPart(arrow, k));
  };
  make('top', new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, -1, 0), 'Top view');
  make('front', new THREE.Vector3(0, 1.2, 3.9), new THREE.Vector3(0, -0.25, -1), 'Front view');
  make('side', new THREE.Vector3(3.9, 1.2, 0), new THREE.Vector3(-1, -0.25, 0), 'Side view');
  scene.add(arrows);
}

// ---------- The board ----------

const cubes = createCubeBoard({
  stage,
  elix,
  size: SIZE,
  tall: TALL,
  blockers: [arrows],
  onChange: () => changed(),
});
const layerColor = (cell) => LAYERS[cell[1]].hex;

// An empty board still shows its dot paper.
const EMPTY = (() => {
  const xs = [];
  const ys = [];
  for (const [x, y, z] of [[0, 0, 0], [SIZE, 0, 0], [0, 0, SIZE], [SIZE, 0, SIZE], [0, 3, 0]]) {
    const [sx, sy] = isoPoint(x, y, z);
    xs.push(sx);
    ys.push(sy);
  }
  return { xs, ys };
})();

const CUBE8 = shapeKey([0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z]))));

function changed() {
  const cells = cubes.cells();
  document.getElementById('paper').innerHTML = isoSvg(cells, layerColor, { dots: true, pad: 0.6, empty: EMPTY });
  const v = views(cells, SIZE, TALL);
  for (const k of ['top', 'front', 'side']) document.getElementById(`view-${k}`).innerHTML = viewSvg(v[k], SIZE, TALL);
  document.getElementById('volume').textContent = `🧊 ${cells.length} cube${cells.length === 1 ? '' : 's'}`;

  if (cells.length === 8 && shapeKey(cells) === CUBE8 && complete('cube')) {
    elix.say('A cube looks the same from the top, the front, and the side: a square every time!', { mood: 'wow', ms: 6000 });
  }
  checkPuzzle(cells, v);
}

// ---------- Looking from the top, front, and side ----------

const VIEW_AT = {
  top: new THREE.Vector3(0, 40, 0.01),
  front: new THREE.Vector3(0, 1.2, 40),
  side: new THREE.Vector3(40, 1.2, 0),
};
const TARGET = new THREE.Vector3(0, 1.2, 0);
const HOME = new THREE.Vector3(7.4, 8, 10);
let flight = null;

// The wide lens js/scene.js uses for this shape of stage.
function homeFov() {
  const aspect = camera.aspect;
  return aspect >= 1.2 ? 45 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(22.5)) * 1.2 / aspect));
}
// A narrow lens from far away: nearly flat, the way a view is drawn.
const viewFov = () => THREE.MathUtils.radToDeg(2 * Math.atan(3.6 / 40 / Math.min(camera.aspect, 1)));

function fly(to, fov, onLand) {
  flight = { from: camera.position.clone(), to, fov0: camera.fov, fov, t: 0, onLand };
  controls.target.copy(TARGET);
}

// The flight runs on its own clock, so it lands even while paused.
let last = performance.now();
(function tick() {
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 0.8);
    const e = flight.t < 0.5 ? 2 * flight.t * flight.t : 1 - (-2 * flight.t + 2) ** 2 / 2;
    camera.position.lerpVectors(flight.from, flight.to, e);
    camera.fov = THREE.MathUtils.lerp(flight.fov0, flight.fov, e);
    camera.updateProjectionMatrix();
    if (flight.t === 1) {
      const done = flight.onLand;
      flight = null;
      done?.();
    }
  }
  requestAnimationFrame(tick);
}());

function look(k) {
  arrows.visible = false;
  fly(VIEW_AT[k].clone(), viewFov(), () => {
    if (!looked.has(k)) {
      looked.add(k);
      if (looked.size === 3 && complete('look')) {
        elix.say('You looked from all three sides. Each view is flat, like a shadow!', { mood: 'wow', ms: 5000 });
        return;
      }
    }
    elix.say(`This is the ${PARTS[k].name.toLowerCase()}. Does it match the squares in the panel?`, { ms: 4000, important: false });
  });
  document.getElementById('hint').textContent = 'Drag to turn back, or press Reset view';
}

function home() {
  arrows.visible = true;
  fly(HOME.clone().add(TARGET), homeFov());
  document.getElementById('hint').textContent = 'Tap the board or a cube to add one · Drag to turn';
}

// Turning the camera by hand leaves the flat view: back to a normal lens.
controls.addEventListener('start', () => {
  if (flight) return;
  arrows.visible = true;
  if (Math.abs(camera.fov - homeFov()) > 1) {
    camera.fov = homeFov();
    camera.updateProjectionMatrix();
    camera.position.sub(controls.target).setLength(14).add(controls.target);
  }
});

document.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => look(b.dataset.look)));
document.getElementById('reset').addEventListener('click', home);
camera.position.copy(HOME).add(TARGET);
controls.target.copy(TARGET);
controls.update();

// ---------- Build tools ----------

document.querySelectorAll('[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    cubes.setTool(btn.dataset.tool);
    document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  });
});
document.getElementById('clear').addEventListener('click', () => cubes.clear());

// ---------- Draw on dot paper ----------

// The paper's dots are (u, v) with u + v even: u steps across, v steps down
// by half a cube. A cube's edges go three ways: (1, 1), (-1, 1), and (0, 2).
const COS = Math.cos(Math.PI / 6);
const PAPER_U = 8;
const PAPER_V = 12;
const DIRS = [[1, 1], [-1, 1], [0, 2]];
const lattice = (x, y, z) => [x - z, x + z - 2 * y];
const segKey = (a, b) => [a, b].map((p) => p.join(',')).sort().join('|');

// What the book draws for a cuboid L long (x), H high (y), and B deep (z):
// the edges of the three faces you can see, with or without the unit cubes.
function drawingOf([L, H, B], units) {
  const segs = new Set();
  const line = (from, axis, length) => {
    for (let i = 0; i < length; i++) {
      const a = [...from];
      a[axis] += i;
      const b = [...a];
      b[axis] += 1;
      segs.add(segKey(lattice(...a), lattice(...b)));
    }
  };
  const steps = (n) => (units ? [...Array(n + 1).keys()] : [0, n]);
  // Top (y = H): lines along x at each z, and along z at each x.
  for (const z of steps(B)) line([0, H, z], 0, L);
  for (const x of steps(L)) line([x, H, 0], 2, B);
  // Right (x = L): along y at each z, along z at each y.
  for (const z of steps(B)) line([L, 0, z], 1, H);
  for (const y of steps(H)) line([L, y, 0], 2, B);
  // Front (z = B): along x at each y, along y at each x.
  for (const y of steps(H)) line([0, y, B], 0, L);
  for (const x of steps(L)) line([x, 0, B], 1, H);
  return normalize(segs);
}

// The same drawing anywhere on the paper gives the same key.
function normalize(segs) {
  const pts = [...segs].flatMap((s) => s.split('|').map((p) => p.split(',').map(Number)));
  if (!pts.length) return '';
  const minU = Math.min(...pts.map((p) => p[0]));
  const minV = Math.min(...pts.map((p) => p[1]));
  const dv = ((minU + minV) % 2 + 2) % 2 ? minV - 1 : minV;
  return [...segs].map((s) => segKey(...s.split('|').map((p) => {
    const [u, v] = p.split(',').map(Number);
    return [u - minU, v - dv];
  }))).sort().join(' ');
}

const SHAPES = [
  { name: 'a unit cube', dims: [1, 1, 1], line: 'A unit cube on dot paper: three faces, nine lines!' },
  { name: 'a cuboid of 2 unit cubes', dims: [2, 1, 1], line: 'Two unit cubes in a cuboid. Any way round is right!' },
  { name: 'a cuboid 3 long, 2 deep, and 1 high', dims: [3, 1, 2], line: 'A bigger cuboid, drawn the book’s way!' },
];
const perms = ([a, b, c]) => [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];
let shape = 0;
let drawn = new Set();
let history = [];
let picked = null;
const drawnShapes = new Set();
const sheet = document.getElementById('sheet');

function renderSheet() {
  let out = '';
  for (const s of drawn) {
    const [a, b] = s.split('|').map((p) => p.split(',').map(Number));
    out += `<line x1="${(a[0] * COS).toFixed(3)}" y1="${a[1] / 2}" x2="${(b[0] * COS).toFixed(3)}" y2="${b[1] / 2}"/>`;
  }
  for (let u = 0; u <= PAPER_U; u++) {
    for (let v = u % 2; v <= PAPER_V; v += 2) {
      const on = picked && picked[0] === u && picked[1] === v;
      out += `<circle cx="${(u * COS).toFixed(3)}" cy="${v / 2}" r="${on ? 0.16 : 0.07}" class="${on ? 'picked' : ''}"/>`;
    }
  }
  sheet.innerHTML = out;
  document.getElementById('draw-task').textContent = `Draw ${SHAPES[shape].name}.`;
}
sheet.setAttribute('viewBox', `-0.4 -0.4 ${(PAPER_U * COS + 0.8).toFixed(2)} ${PAPER_V / 2 + 0.8}`);

sheet.addEventListener('click', (e) => {
  const pt = sheet.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(sheet.getScreenCTM().inverse());
  // The nearest dot.
  let best = null;
  let bestD = 0.55;
  for (let u = 0; u <= PAPER_U; u++) {
    for (let v = u % 2; v <= PAPER_V; v += 2) {
      const d = Math.hypot(u * COS - p.x, v / 2 - p.y);
      if (d < bestD) { best = [u, v]; bestD = d; }
    }
  }
  if (!best) return;
  if (!picked) {
    picked = best;
  } else if (picked[0] === best[0] && picked[1] === best[1]) {
    picked = null;
  } else {
    const du = best[0] - picked[0];
    const dv = best[1] - picked[1];
    const dir = DIRS.find(([a, b]) => {
      const n = a ? du / a : dv / b;
      return Number.isInteger(n) && n !== 0 && du === a * n && dv === b * n;
    });
    if (!dir) {
      elix.say('On dot paper, lines go only three ways: straight up and down, or along the two slants.', { mood: 'oops', ms: 4500 });
      picked = best;
    } else {
      const n = dir[0] ? du / dir[0] : dv / dir[1];
      const s = Math.sign(n);
      const added = [];
      for (let i = 0; i < Math.abs(n); i++) {
        const a = [picked[0] + dir[0] * s * i, picked[1] + dir[1] * s * i];
        const b = [a[0] + dir[0] * s, a[1] + dir[1] * s];
        const k = segKey(a, b);
        if (!drawn.has(k)) { drawn.add(k); added.push(k); }
      }
      if (added.length) history.push(added);
      picked = best;
      checkDrawing();
    }
  }
  renderSheet();
});

function checkDrawing() {
  const mine = normalize(drawn);
  const target = SHAPES[shape];
  const ok = perms(target.dims).some((d) => mine === drawingOf(d, false) || mine === drawingOf(d, true));
  if (!ok) return;
  picked = null;
  drawnShapes.add(shape);
  elix.say(target.line, { mood: 'wow', ms: 4000 });
  if (drawnShapes.size === SHAPES.length && complete('draw')) {
    setTimeout(() => elix.say('You can draw solids on flat paper now, just like the book!', { mood: 'wow', ms: 4500 }), 4200);
  }
  setTimeout(() => nextShape(), 2200);
}

// The shape on the board too, so she can turn it and look.
function showShape() {
  const [L, H, B] = SHAPES[shape].dims;
  const cells = [];
  for (let x = 0; x < L; x++) for (let y = 0; y < H; y++) for (let z = 0; z < B; z++) cells.push([x, y, z]);
  cubes.load(cells);
}

function nextShape() {
  shape = (shape + 1) % SHAPES.length;
  drawn = new Set();
  history = [];
  picked = null;
  showShape();
  renderSheet();
}

document.getElementById('draw-undo').addEventListener('click', () => {
  history.pop()?.forEach((k) => drawn.delete(k));
  picked = null;
  renderSheet();
});
document.getElementById('draw-clear').addEventListener('click', () => {
  drawn = new Set();
  history = [];
  picked = null;
  renderSheet();
});
document.getElementById('draw-next').addEventListener('click', () => nextShape());
document.getElementById('draw-show').addEventListener('click', showShape);

// ---------- Which view is it? ----------

const NAME_SOLIDS = [
  [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [0, 0, 1]],
  [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 0, 0], [0, 0, 1], [0, 0, 2]],
];
let nameSolid = 0;
let nameOrder = [];
let named = 0;

function startNaming() {
  const solid = NAME_SOLIDS[nameSolid];
  cubes.load(solid);
  nameOrder = ['front', 'top', 'side'].sort(() => Math.random() - 0.5);
  showNaming();
}

function showNaming() {
  const v = views(cubes.cells(), SIZE, TALL);
  const k = nameOrder[0];
  document.getElementById('name-grid').innerHTML = viewSvg(v[k], SIZE, TALL);
  document.getElementById('name-count').textContent = `${named} of 6`;
}

document.querySelectorAll('[data-name]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!nameOrder.length) startNaming();
    const v = views(cubes.cells(), SIZE, TALL);
    const shown = v[nameOrder[0]];
    // Right if it matches that view (two views can look alike).
    if (!sameView(v[btn.dataset.name], shown)) {
      elix.say('Not that one. Look at the solid from there, using the red arrows.', { mood: 'oops', ms: 4000 });
      return;
    }
    named = Math.min(named + 1, 6);
    elix.say(`Yes, that’s the ${btn.dataset.name} view!`, { ms: 2500, important: false });
    nameOrder.shift();
    if (!nameOrder.length) {
      nameSolid = (nameSolid + 1) % NAME_SOLIDS.length;
      if (named >= 6 && complete('whichview')) {
        elix.say('Six views named! You can see a solid from every side in your head.', { mood: 'wow', ms: 5000 });
      }
      setTimeout(startNaming, 1500);
      return;
    }
    showNaming();
  });
});
document.getElementById('name-start').addEventListener('click', startNaming);

// ---------- Build it from its views ----------

const PUZZLES = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 0]],
  [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]],
  // A 2 × 2 × 2 cube makes these views too: views can hide cubes.
  [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 0], [1, 1, 1]],
];
let puzzle = -1;
const solvedPuzzles = new Set();

function showPuzzle() {
  const v = views(PUZZLES[puzzle], SIZE, TALL);
  for (const k of ['top', 'front', 'side']) document.getElementById(`goal-${k}`).innerHTML = viewSvg(v[k], SIZE, TALL);
  document.getElementById('goal-count').textContent = `Puzzle ${puzzle + 1} of ${PUZZLES.length}`;
  document.getElementById('goal').hidden = false;
}

function checkPuzzle(cells, v) {
  if (puzzle < 0 || !cells.length) return;
  const goal = views(PUZZLES[puzzle], SIZE, TALL);
  // The goal's views are drawn from the corner; hers can be anywhere on the board.
  const shift = (set) => {
    const pts = [...set].map((s) => s.split(',').map(Number));
    const minC = Math.min(...pts.map((p) => p[0]));
    const maxR = Math.max(...pts.map((p) => p[1]));
    return new Set(pts.map(([c, r]) => `${c - minC},${r - maxR}`));
  };
  const match = ['top', 'front', 'side'].every((k) => sameView(shift(v[k]), shift(goal[k])));
  if (!match) return;
  solvedPuzzles.add(puzzle);
  const same = shapeKey(cells) === shapeKey(PUZZLES[puzzle]);
  elix.say(same
    ? 'All three views match! You built it from the drawings.'
    : `All three views match! Mine used ${PUZZLES[puzzle].length} cubes and yours uses ${cells.length}. Views can hide cubes!`, { mood: 'wow', ms: 6000 });
  if (solvedPuzzles.size === PUZZLES.length && complete('fromviews')) {
    setTimeout(() => elix.say('Every puzzle solved, from just three flat drawings!', { mood: 'wow', ms: 4500 }), 6200);
  }
  const done = puzzle;
  setTimeout(() => {
    if (puzzle === done) {
      puzzle = (puzzle + 1) % PUZZLES.length;
      cubes.clear();
      showPuzzle();
    }
  }, 4000);
}

document.getElementById('goal-start').addEventListener('click', () => {
  puzzle = (puzzle + 1) % PUZZLES.length;
  cubes.clear();
  showPuzzle();
  elix.say('Build a solid that makes these three views. Turn it to check!', { ms: 4500 });
});

// ---------- Start ----------

renderSheet();
changed();
