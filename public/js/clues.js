// Clues from the ground: a dig, seen from the side. She taps or brushes the
// soil away, one spot at a time, and finds things in the layers: a coin,
// painted gray ware and charcoal, black-and-red ware, a bone, and a tool. The
// rule is stratigraphy: dig from the top down, and deeper layers are older.
// The age labels only go where that rule allows, and Cello says why. Switch
// off "Layers stay put" and an old pit has carried a painted gray pot down
// into the older layer, so a find looks out of place.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  pgw: { name: 'Painted gray ware', text: 'Fine gray pots, painted with black lines and dots. Archaeologists date them to about 1200 to 600 BCE. They were found at Hastinapur and many other places.' },
  brw: { name: 'Black-and-red ware', text: 'Pots that are black inside and around the rim, and red outside. People in India made them for a very long time, so the layers around them help to date them.' },
  charcoal: { name: 'Charcoal', text: 'Burnt wood from an old cooking fire. A lab can test charcoal to find out how old it is (radiocarbon dating).' },
  bone: { name: 'Cattle bone', text: 'A bone from a cow. Bones tell us which animals people kept and ate. Cattle were very important to the Vedic people.' },
  tool: { name: 'Little tool', text: 'A small, sharp tool for cutting. What it’s made of, and how, tells us what people knew how to make.' },
  layers: { name: 'Layers (strata)', text: 'Soil builds up slowly, a layer at a time, over hundreds of years. Where no one has moved it, the deeper layers are usually older.' },
};

// Little pictures for the finds. Colors come from CSS classes.
const ICONS = {
  coin: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="clues-i-coin" cx="20" cy="20" r="13"/><circle class="clues-i-line" cx="20" cy="20" r="8"/></svg>',
  pgw: '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="clues-i-pgw" d="M5 15 H35 C34 27 28 33 20 33 C12 33 6 27 5 15 Z"/><path class="clues-i-line" d="M8 20 H32 M10 25 H30"/><circle class="clues-i-dot" cx="15" cy="29" r="1.2"/><circle class="clues-i-dot" cx="20" cy="30" r="1.2"/><circle class="clues-i-dot" cx="25" cy="29" r="1.2"/></svg>',
  brw: '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="clues-i-brw" d="M8 12 C4 22 9 34 20 34 C31 34 36 22 32 12 Z"/><path class="clues-i-rim" d="M7 12 H33 C33 16 32 18 31.5 19 H8.5 C8 18 7 16 7 12 Z"/></svg>',
  charcoal: '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="clues-i-char" d="M6 28 L12 18 L20 22 L26 14 L34 24 L30 32 L12 33 Z"/></svg>',
  bone: '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="clues-i-bone" d="M11 12 a4 4 0 1 1 6 4 L25 24 a4 4 0 1 1 4 6 a4 4 0 1 1 -6 -4 L15 18 a4 4 0 1 1 -4 -6 Z"/></svg>',
  tool: '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="clues-i-tool" d="M8 30 L28 8 L33 12 L14 33 Z"/></svg>',
};

// The layers, top to bottom, and the age label that belongs on each.
const LAYERS = [
  { name: 'Top layer', label: 'Today' },
  { name: 'Gray layer', label: 'About 1200–600 BCE' },
  { name: 'Brown layer', label: 'Even older' },
  { name: 'Bottom layer', label: 'Before people lived here' },
];
const COLS = 6;
// Where the finds are: "row,col".
const FINDS = { '0,2': 'coin', '1,1': 'pgw', '1,4': 'charcoal', '2,0': 'brw', '2,3': 'bone', '2,5': 'tool' };
const PIT = ['1,4', '2,4']; // when the rule is off: a pit dug down from the gray layer
const FIND_NAMES = { coin: 'a coin from our time' };

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const trenchEl = $('trench');

const lesson = createLesson({
  topic: 'clues',
  parts: PARTS,
  stageEl,
  greeting: 'You’re an archaeologist! Brush the soil away, from the top down, and see what’s hiding.',
  allPartsLine: 'You found all six clues! That’s how historians know about the past.',
  doneLine: 'Every star! You read the ground like a real archaeologist. 🏺',
});
const { cello, complete } = lesson;

let layersStay = true;
let paused = false;
let dig; // { dug: Set of "row,col", labels: [label index or null] }

// ---------- Drawing ----------

const findAt = (key) => {
  if (!layersStay && key === '2,4') return 'pgw-pit'; // fell down the pit
  return FINDS[key];
};

function draw() {
  let html = '';
  LAYERS.forEach((layer, row) => {
    const label = dig.labels[row];
    html += `<button class="clues-spot${label === row ? ' set' : ''}" data-spot="${row}" aria-label="${layer.name}: age label">${label === row ? LAYERS[row].label : `?<small>${layer.name}</small>`}</button>`;
    for (let col = 0; col < COLS; col++) {
      const key = `${row},${col}`;
      const pit = !layersStay && PIT.includes(key) ? ' clues-pit' : '';
      if (!dig.dug.has(key)) {
        html += `<button class="clues-cell clues-row${row}${pit}" data-cell="${key}" aria-label="${layer.name}, spot ${col + 1}: dig"></button>`;
        continue;
      }
      const find = findAt(key);
      const part = find === 'pgw-pit' ? 'pgw' : find;
      const inner = find ? `<span class="clues-find"${PARTS[part] ? ` data-part="${part}"` : ''} title="${PARTS[part]?.name ?? FIND_NAMES[find]}">${ICONS[part]}</span>` : '';
      html += `<div class="clues-cell clues-row${row} dug${pit}">${inner}</div>`;
    }
  });
  trenchEl.innerHTML = html;
  const used = new Set(dig.labels);
  $('tray').innerHTML = LAYERS.map((l, i) => (used.has(i) ? '' : `<button class="clues-chip" data-piece="${i}">${l.label}</button>`)).join('') || '<span class="clues-hint">Every layer has its label!</span>';
}

function newDig() {
  dig = { dug: new Set(), labels: LAYERS.map(() => null), sawPit: false };
  draw();
}

// ---------- Digging ----------

const rowDone = (row) => Array.from({ length: COLS }, (_, c) => `${row},${c}`).every((k) => dig.dug.has(k));

let lastRefusal = 0;
function tryDig(key, { brushing = false } = {}) {
  if (paused) {
    if (!brushing) cello.say('We’re paused. Press Pause again to dig.', { ms: 2500 });
    return;
  }
  if (dig.dug.has(key)) return;
  const [row, col] = key.split(',').map(Number);
  if (row > 0 && !dig.dug.has(`${row - 1},${col}`)) {
    // While brushing, say it once, not for every spot the finger crosses.
    if (Date.now() - lastRefusal > 2500) {
      cello.say(`Dig from the top down! The ${LAYERS[row - 1].name.toLowerCase()} still covers this spot.`, { mood: 'wow', ms: 4500 });
      lastRefusal = Date.now();
    }
    const cell = trenchEl.querySelector(`[data-cell="${key}"]`);
    cell?.classList.add('refused');
    setTimeout(() => cell?.classList.remove('refused'), 450);
    complete('order');
    return;
  }
  dig.dug.add(key);
  draw();
  onFound(key, row);
}

function onFound(key, row) {
  const find = findAt(key);
  if (find === 'pgw-pit') {
    complete('pit');
    cello.say('A painted gray pot, down in the older layer? Look at the soil: dark and loose. Someone dug a pit long ago, and it fell in. Archaeologists watch for pits!', { mood: 'wow', ms: 9000 });
  } else if (find === 'pgw') {
    if (complete('pgw')) cello.say('A gray pot with black lines: painted gray ware! Tap it to learn more.', { mood: 'wow', ms: 5000 });
  } else if (find === 'brw') {
    if (complete('brw')) cello.say('Black around the rim, red below: black-and-red ware! It’s deeper, so it’s older.', { mood: 'wow', ms: 5000 });
  } else if (find === 'coin') {
    cello.say('A coin from our time, in the top layer. The top is the youngest!', { ms: 4000 });
  } else if (find) {
    cello.say('You found something! Tap it to see what it is.', { important: false });
  }
  if (rowDone(0) && row === 0 && complete('dig')) cello.say('The top layer is gone! Now the gray layer shows.', { ms: 4000 });
  if (row === 3 && complete('bottom')) cello.say('The bottom: no pots, no bones, no charcoal. People hadn’t lived here yet!', { ms: 5000 });
}

// A tap digs one spot; a finger or mouse held down brushes many.
let brushing = false;
trenchEl.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('[data-cell]');
  if (!cell || e.button > 0) return;
  brushing = true;
  tryDig(cell.dataset.cell);
});
window.addEventListener('pointermove', (e) => {
  if (!brushing) return;
  const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
  if (cell && trenchEl.contains(cell)) tryDig(cell.dataset.cell, { brushing: true });
});
window.addEventListener('pointerup', () => { brushing = false; });
window.addEventListener('pointercancel', () => { brushing = false; });
// The keyboard (Enter on a spot) has no pointer.
trenchEl.addEventListener('click', (e) => {
  const cell = e.target.closest('[data-cell]');
  if (cell && e.detail === 0) tryDig(cell.dataset.cell);
});

// ---------- Age labels ----------

let refusal = '';
function canLabel(piece, spot) {
  const age = Number(piece.dataset.piece); // 0 is youngest
  const row = Number(spot.dataset.spot);
  if (paused) {
    refusal = 'We’re paused. Press Pause again to play.';
    return false;
  }
  if (dig.labels[row] !== null) {
    refusal = 'That layer has its label already.';
    return false;
  }
  if (![...dig.dug].some((k) => k.startsWith(`${row},`))) {
    refusal = `Dig into the ${LAYERS[row].name.toLowerCase()} first, and see what’s in it.`;
    return false;
  }
  if (age === row) return true;
  // Explain with the neighbors: the layer above is younger, the one below older.
  const above = dig.labels.slice(0, row).map((a, r) => (a === null ? null : r)).filter((r) => r !== null).pop();
  const below = dig.labels.slice(row + 1).findIndex((a) => a !== null);
  if (age < row && above !== undefined) {
    refusal = `This layer is under the “${LAYERS[above].label}” layer, so it must be older than that.`;
  } else if (age > row && below !== -1) {
    refusal = `This layer is on top of the “${LAYERS[row + 1 + below].label}” layer, so it must be younger than that.`;
  } else if (age < row) {
    refusal = 'Too young for down here! Deeper is older, and there are layers above this one.';
  } else {
    refusal = row === 0 ? 'This is the top layer, with a coin from our time. It’s the youngest!' : 'Too old for here! There’s still a layer under this one, and deeper is older.';
  }
  return false;
}

createDrag({
  root: $('scene'),
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: canLabel,
  onRefuse: () => { if (refusal) cello.say(refusal, { mood: 'wow', ms: 5500 }); },
  onDrop: (piece, spot) => {
    const row = Number(spot.dataset.spot);
    dig.labels[row] = Number(piece.dataset.piece);
    draw();
    if (dig.labels.every((a) => a !== null)) {
      complete('label');
      cello.say('Every layer has its age: the deeper you dig, the further back in time you go!', { mood: 'wow', ms: 6000 });
    } else if (row === 1) {
      cello.say('The painted gray ware tells us this layer’s age: about 1200 to 600 BCE.', { ms: 5000 });
    } else {
      cello.say('Yes! Deeper is older.', { ms: 3000 });
    }
  },
});

// ---------- The panel ----------

bindToggle('rule-layers', (on) => {
  layersStay = on;
  newDig();
  cello.say(on
    ? 'A fresh dig, where no one has moved the soil.'
    : 'A new dig. Long ago, someone dug a pit here. Dig down, and look for something out of place!', { mood: on ? 'happy' : 'wow', ms: 5500 });
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

$('reset').addEventListener('click', () => {
  newDig();
  cello.say('A fresh dig! Start at the top.', { important: false });
});

newDig();
