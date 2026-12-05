import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, makeLabel } from './scene.js';
import { createExplorer, bindSlider } from './explorer.js';
import { LAYERS } from './cubes.js';
import { createFigure } from './organs.js';

// Layer by layer (Measurement, Chapter 8, Lesson 3: Volume of a Cube and a
// Cuboid). Sliders set a cuboid's length and breadth, which lay one layer of
// 1-cm cubes, and its height, which stacks layers. The panel writes the sums
// as she goes (5 × 4 = 20 in a layer; 20 × 2 = 40), so the rule
// length × breadth × height is what she has been doing all along.
//
// Two more scenes: an empty glass box to guess and fill, and a 1-meter cube
// beside a child her size, filled with 1-cm cubes: a row of 100, a layer of
// 10,000, and 1,000,000 in all.

const PARTS = {
  length: { name: 'Length', text: 'How long the cuboid is, from left to right. It tells you how many cubes in each row.' },
  breadth: { name: 'Breadth', text: 'How wide the cuboid is, from front to back. Length × breadth is how many cubes in one layer.' },
  height: { name: 'Height', text: 'How tall the cuboid is. It tells you how many layers are stacked up.' },
  cube: { name: '1 cubic centimeter (cm³)', text: 'Each little cube is 1 cm long, 1 cm wide, and 1 cm high. That much space is 1 cubic centimeter.' },
};

const MAX = { l: 8, b: 6, h: 6 };
let mode = 'build'; // build, box, or meter
let stackedOnce = false;
const fmt = (n) => n.toLocaleString('en-US');

// ---------- Stage ----------

const stageEl = document.getElementById('stage');
const stage = createStage(stageEl);
const { scene, camera, controls } = stage;
stage.autoShadows(9);
scene.fog.near = 40;
scene.fog.far = 70;
controls.maxDistance = 30;

const explorer = createExplorer({
  topic: 'cuboidvolume',
  parts: PARTS,
  stage,
  stageEl,
  skins: [],
  greeting: 'Slide the length and breadth to lay one layer of cubes. Then stack layers with the height!',
  allPartsLine: 'Length, breadth, height, and the cubic centimeter: you know them all!',
});
const { elix, complete, tagPart } = explorer;

const table = new THREE.Mesh(
  new RoundedBoxGeometry(11, 0.3, 8.5, 2, 0.12),
  new THREE.MeshStandardMaterial({ color: 0xe8c387, roughness: 0.8 }),
);
table.position.y = -0.15;
scene.add(table);

const cubeGeometry = new RoundedBoxGeometry(0.95, 0.95, 0.95, 2, 0.06);
const white = new THREE.Color(0xffffff);

// ---------- Build: the cuboid, layer by layer ----------

const build = new THREE.Group();
scene.add(build);
const size = { l: 4, b: 3, h: 1 };
const cuboid = new THREE.InstancedMesh(cubeGeometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), MAX.l * MAX.b * MAX.h);
cuboid.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
build.add(tagPart(cuboid, 'cube'));
const heights = new Float32Array(MAX.l * MAX.b * MAX.h).fill(12); // where each cube is now, so new ones drop in
const matrix = new THREE.Matrix4();
const color = new THREE.Color();

// Bars along three edges, for length, breadth, and height.
const barMaterial = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 });
const bars = {
  length: new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.12), barMaterial(0xff5a5f)),
  breadth: new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1), barMaterial(0x5b8def)),
  height: new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.12), barMaterial(0x3a9a5a)),
};
const barGrab = new THREE.MeshBasicMaterial({ visible: false });
const dimLabels = {};
for (const [k, bar] of Object.entries(bars)) {
  const grab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), barGrab);
  grab.scale.set(k === 'length' ? 1 : 0.6, k === 'height' ? 1 : 0.6, k === 'breadth' ? 1 : 0.6);
  bar.add(grab);
  build.add(tagPart(bar, k));
  dimLabels[k] = makeLabel('');
  build.add(dimLabels[k]);
}

const index = (x, y, z) => (y * MAX.b + z) * MAX.l + x;
function cubeAt(x, y, z) {
  return new THREE.Vector3(x - size.l / 2 + 0.5, y + 0.5, z - size.b / 2 + 0.5);
}

function layoutBars() {
  const { l, b, h } = size;
  const front = b / 2 + 0.25;
  const right = l / 2 + 0.25;
  bars.length.scale.x = l;
  bars.length.position.set(0, 0.06, front);
  bars.breadth.scale.z = b;
  bars.breadth.position.set(right, 0.06, 0);
  bars.height.scale.y = h;
  bars.height.position.set(right, h / 2, front);
  dimLabels.length.position.set(0, -0.35, front + 0.45);
  dimLabels.breadth.position.set(right + 0.9, -0.2, 0);
  dimLabels.height.position.set(right + 0.5, h + 0.35, front + 0.3);
  dimLabels.length.element.textContent = `length = ${l} cm`;
  dimLabels.breadth.element.textContent = `breadth = ${b} cm`;
  dimLabels.height.element.textContent = `height = ${h} cm`;
}

function placeCubes(dt) {
  const step = 1 - Math.exp(-dt * 12); // the same speed at any frame rate
  let n = 0;
  for (let y = 0; y < MAX.h; y++) {
    for (let z = 0; z < MAX.b; z++) {
      for (let x = 0; x < MAX.l; x++) {
        const i = index(x, y, z);
        const shown = x < size.l && z < size.b && y < size.h;
        if (!shown) {
          heights[i] = y + 6; // gone: the next time it shows, it drops in from above
          continue;
        }
        const p = cubeAt(x, y, z);
        heights[i] += (p.y - heights[i]) * step;
        matrix.makeTranslation(p.x, heights[i], p.z);
        cuboid.setMatrixAt(n, matrix);
        cuboid.setColorAt(n, color.setHex(LAYERS[y].hex));
        n++;
      }
    }
  }
  cuboid.count = n;
  cuboid.instanceMatrix.needsUpdate = true;
  if (cuboid.instanceColor) cuboid.instanceColor.needsUpdate = true;
  cuboid.computeBoundingSphere();
}
stage.onFrame(placeCubes);

// The sums, as she slides.
const madeCubes = new Set();
function changedSize() {
  const { l, b, h } = size;
  const layer = l * b;
  const v = layer * h;
  layoutBars();
  document.getElementById('sum-layer').innerHTML = `In 1 layer: <b>${l} × ${b} = ${layer}</b> cubes`;
  document.getElementById('sum-layers').innerHTML = h === 1
    ? 'There’s just 1 layer.'
    : `In ${h} layers: <b>${layer} × ${h} = ${fmt(v)}</b> cubes`;
  document.getElementById('sum-volume').innerHTML = `Volume = ${l} × ${b} × ${h} = <b>${fmt(v)} cm³</b>`;
  if (mode === 'build') document.getElementById('volume').textContent = `🧊 ${fmt(v)} cm³`;

  if (layer === 20 && h === 1 && complete('layer')) {
    elix.say('One layer of 20 cubes! Now stack another layer with the height.', { mood: 'wow', ms: 4500 });
  }
  if (v === 40 && h >= 2 && complete('stack')) {
    elix.say(`${layer} cubes in a layer, ${h} layers: ${layer} × ${h} = 40 cubic centimeters!`, { mood: 'wow', ms: 5000 });
  }
  if (l === b && b === h && l <= 5) {
    fillCubeRow(l);
  }
}

for (const k of ['l', 'b', 'h']) {
  bindSlider(k, (v) => `${v} cm`, (v) => {
    const grew = k === 'h' && v > size.h;
    size[k] = v;
    changedSize();
    if (grew && v >= 2 && !stackedOnce) {
      stackedOnce = true;
      elix.say('Each new layer has the same number of cubes. So we can multiply!', { ms: 4500 });
    }
  });
}

// The book's table: cubes with edges 1 to 5 cm, by counting and by multiplying.
function fillCubeRow(n) {
  if (madeCubes.has(n)) return;
  madeCubes.add(n);
  const row = document.querySelector(`[data-edge="${n}"]`);
  row.querySelector('.count').textContent = `${n ** 3} cm³`;
  row.querySelector('.times').textContent = `${n} × ${n} × ${n} = ${n ** 3} cm³`;
  row.classList.add('done');
  if (madeCubes.size === 5 && complete('cubes')) {
    elix.say('1, 8, 27, 64, 125: every cube’s volume is edge × edge × edge!', { mood: 'wow', ms: 5500 });
  } else {
    elix.say(`A cube with ${n} cm edges: ${n} × ${n} × ${n} = ${n ** 3} cubic centimeters.`, { ms: 3500, important: false });
  }
}

// ---------- Fill the box ----------

const BOXES = [[4, 3, 2], [3, 3, 3], [5, 2, 3], [6, 2, 2], [4, 4, 2]];
let boxIndex = 0;
const box = new THREE.Group();
box.visible = false;
scene.add(box);
const glass = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshPhysicalMaterial({ color: 0xcfefff, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }),
);
const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x22303d }));
box.add(glass, rim);
const fill = new THREE.InstancedMesh(cubeGeometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 64);
fill.count = 0;
box.add(fill);
const boxLabels = [makeLabel(''), makeLabel(''), makeLabel('')];
boxLabels.forEach((lb) => box.add(lb));
let pouring = null;
let guessValue = 10;

function showBox() {
  const [l, b, h] = BOXES[boxIndex];
  glass.scale.set(l, h, b);
  rim.scale.set(l, h, b);
  glass.position.y = rim.position.y = h / 2;
  fill.count = 0;
  boxLabels[0].element.textContent = `${l} cm`;
  boxLabels[0].position.set(0, -0.35, b / 2 + 0.4);
  boxLabels[1].element.textContent = `${b} cm`;
  boxLabels[1].position.set(l / 2 + 0.6, -0.2, 0);
  boxLabels[2].element.textContent = `${h} cm`;
  boxLabels[2].position.set(l / 2 + 0.5, h / 2, b / 2 + 0.2);
  document.getElementById('box-text').textContent = `This glass box is ${l} cm long, ${b} cm wide, and ${h} cm high. How many 1-cm cubes fill it?`;
  if (mode === 'box') document.getElementById('volume').textContent = '📦 ? cm³';
}

stage.onFrame((dt) => {
  if (!pouring) return;
  const [l, b, h] = BOXES[boxIndex];
  const total = l * b * h;
  pouring.t += dt;
  const n = Math.min(total, Math.floor(pouring.t * 14));
  for (let i = fill.count; i < n; i++) {
    const y = Math.floor(i / (l * b));
    const z = Math.floor((i % (l * b)) / l);
    const x = i % l;
    matrix.makeTranslation(x - l / 2 + 0.5, y + 0.5, z - b / 2 + 0.5);
    fill.setMatrixAt(i, matrix);
    fill.setColorAt(i, color.setHex(LAYERS[y].hex));
  }
  fill.count = n;
  fill.instanceMatrix.needsUpdate = true;
  if (fill.instanceColor) fill.instanceColor.needsUpdate = true;
  document.getElementById('volume').textContent = `📦 ${n} cm³`;
  if (n === total) {
    pouring = null;
    if (guessValue === total) {
      complete('guess');
      elix.say(`Exactly ${total}! ${l} × ${b} × ${h} = ${total} cubic centimeters.`, { mood: 'wow', ms: 5000 });
    } else {
      elix.say(`It holds ${total}. Count one layer (${l} × ${b} = ${l * b}), then times the ${h} layers.`, { mood: 'oops', ms: 6000 });
    }
  }
});

bindSlider('guess', (v) => `${v} cubes`, (v) => { guessValue = v; });
document.getElementById('pour').addEventListener('click', () => {
  if (pouring) return;
  fill.count = 0;
  pouring = { t: 0 };
});
document.getElementById('new-box').addEventListener('click', () => {
  boxIndex = (boxIndex + 1) % BOXES.length;
  pouring = null;
  showBox();
});

// ---------- How big is 1 cubic meter? ----------

const M = 4; // 1 meter, in stage units
const meter = new THREE.Group();
meter.visible = false;
scene.add(meter);
{
  const paper = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.9 });
  const h = M / 2;
  for (const axis of ['x', 'y', 'z']) {
    for (const a of [-h, h]) {
      for (const b of [-h, h]) {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, M, 8), paper);
        if (axis === 'x') { stick.rotation.z = Math.PI / 2; stick.position.set(0, a + h, b); }
        if (axis === 'y') stick.position.set(a, h, b);
        if (axis === 'z') { stick.rotation.x = Math.PI / 2; stick.position.set(a, b + h, 0); }
        meter.add(stick);
      }
    }
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(M, 0.02, M), paper);
  base.position.y = 0.01;
  meter.add(base);
  const sizeLabel = makeLabel('1 m');
  sizeLabel.position.set(0, -0.3, h + 0.4);
  meter.add(sizeLabel);
  const sideLabel = makeLabel('1 m');
  sideLabel.position.set(h + 0.5, h, h);
  meter.add(sideLabel);
  // A child about 1.4 m tall, for scale.
  const kid = createFigure(new THREE.MeshStandardMaterial({ color: 0xc68a5e, roughness: 0.6 }));
  const k = (1.4 * M) / 6.7;
  kid.scale.setScalar(k);
  kid.position.set(-h - 1.6, 3.65 * k, 0.6);
  kid.rotation.y = 0.5; // toward the camera
  meter.add(kid);
  const kidLabel = makeLabel('A child, 1.4 m tall');
  kidLabel.position.set(-h - 1.6, 1.4 * M + 0.4, 0.6);
  meter.add(kidLabel);
}
const TINY = M / 100;
const tinyGeometry = new THREE.BoxGeometry(TINY * 0.9, TINY * 0.9, TINY * 0.9);
const tinyLayer = new THREE.InstancedMesh(tinyGeometry, new THREE.MeshStandardMaterial({ color: 0x22e2cc, roughness: 0.5 }), 10000);
for (let i = 0; i < 10000; i++) {
  matrix.makeTranslation((i % 100) * TINY - M / 2 + TINY / 2, TINY / 2, Math.floor(i / 100) * TINY - M / 2 + TINY / 2);
  tinyLayer.setMatrixAt(i, matrix);
}
tinyLayer.count = 0;
meter.add(tinyLayer);
// The layers already full, as one block under the top layer.
const slab = new THREE.Mesh(new THREE.BoxGeometry(M, 1, M), new THREE.MeshStandardMaterial({ color: 0x1bb9a7, roughness: 0.6 }));
slab.visible = false;
meter.add(slab);

bindSlider('fill', (v) => (v === 0 ? 'empty' : v === 1 ? '1 row' : `${v - 1} layer${v === 2 ? '' : 's'}`), (v) => {
  const layers = Math.max(0, v - 1);
  tinyLayer.count = v === 0 ? 0 : v === 1 ? 100 : 10000;
  tinyLayer.position.y = Math.max(0, layers - 1) * TINY;
  slab.visible = layers > 1;
  slab.scale.y = Math.max(layers - 1, 0.001) * TINY;
  slab.position.y = slab.scale.y / 2;
  const cubesIn = v === 0 ? 0 : v === 1 ? 100 : layers * 10000;
  document.getElementById('fill-text').textContent = v === 0
    ? 'Slide to fill the cube with 1-cm cubes.'
    : v === 1 ? 'One row: 100 cubes, side by side, make 1 meter.'
      : `${layers} layer${layers === 1 ? '' : 's'} of 10,000: ${fmt(cubesIn)} cubes.`;
  if (mode === 'meter') document.getElementById('volume').textContent = `🧊 ${fmt(cubesIn)} cm³`;
  if (v === 1) elix.say('100 tiny cubes in a row, and that’s just one edge!', { ms: 3500, important: false });
  if (v === 2) elix.say('One layer: 100 × 100 = 10,000 cubes!', { mood: 'wow', ms: 3500, important: false });
  if (layers === 100 && complete('meter')) {
    elix.say('A million! 100 × 100 × 100 = 1,000,000 cubic centimeters make 1 cubic meter.', { mood: 'wow', ms: 6500 });
  }
});

// ---------- Scenes ----------

const CAMERAS = {
  build: { at: [6.5, 8, 10], target: [0.5, 1, 0] },
  box: { at: [6, 6.5, 9], target: [0.5, 1, 0] },
  meter: { at: [8, 7, 12], target: [-1, 2.2, 0] },
};

function aimCamera() {
  const c = CAMERAS[mode];
  const near = camera.aspect < 1 ? 0.85 : 1;
  controls.target.set(...c.target);
  camera.position.set(...c.at).sub(controls.target).multiplyScalar(near).add(controls.target);
  controls.update();
}

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    mode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    build.visible = mode === 'build';
    box.visible = mode === 'box';
    meter.visible = mode === 'meter';
    table.visible = mode !== 'meter';
    document.querySelectorAll('[data-for]').forEach((s) => { s.hidden = s.dataset.for !== mode; });
    aimCamera();
    if (mode === 'build') changedSize();
    if (mode === 'box') {
      showBox();
      elix.say('Guess first, then pour the cubes in to check!', { ms: 3500 });
    }
    if (mode === 'meter') {
      document.getElementById('fill').dispatchEvent(new Event('input'));
      elix.say('This cube is 1 meter on every edge. How many 1-cm cubes would fill it?', { ms: 5000 });
    }
  });
});
document.getElementById('reset').addEventListener('click', aimCamera);

// ---------- Try it ----------

const QUIZ = [
  { q: 'A cuboid is 3 cm long, 2 cm wide, and 2 cm high. What is its volume?', choices: ['7 cm³', '12 cm³', '10 cm³'], right: 1, why: '3 × 2 × 2 = 12 cubic centimeters.' },
  { q: 'A cube has edges 11 m long. What is its volume?', choices: ['33 m³', '121 m³', '1,331 m³'], right: 2, why: '11 × 11 × 11 = 1,331 cubic meters. Edge × edge × edge!' },
  { q: 'A cube is made of 1-m cubes, 2 on every edge. What is its volume?', choices: ['4 m³', '6 m³', '8 m³'], right: 2, why: '2 × 2 × 2 = 8 cubic meters.' },
  { q: 'How many 1-cm cubes fill a 1-m cube?', choices: ['100', '10,000', '1,000,000'], right: 2, why: '100 × 100 × 100 = 1,000,000. That’s a lot of tiny cubes!' },
];
let quiz = 0;
const quizSolved = new Set();
const quizButtons = [...document.querySelectorAll('[data-choice]')];

function showQuiz() {
  const item = QUIZ[quiz];
  document.getElementById('quiz-q').textContent = item.q;
  quizButtons.forEach((b, i) => { b.textContent = item.choices[i]; });
  document.getElementById('quiz-count').textContent = `${quizSolved.size} of ${QUIZ.length}`;
}

quizButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = QUIZ[quiz];
    if (Number(btn.dataset.choice) !== item.right) {
      elix.say('Not quite. Try multiplying: length × breadth × height.', { mood: 'oops', ms: 3500 });
      return;
    }
    quizSolved.add(quiz);
    elix.say(item.why, { ms: 4500 });
    if (quizSolved.size === QUIZ.length) complete('quiz');
    quiz = (quiz + 1) % QUIZ.length;
    setTimeout(showQuiz, 1200);
  });
});

// ---------- Start ----------

showQuiz();
showBox();
changedSize();
aimCamera();
