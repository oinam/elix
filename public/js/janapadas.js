// Janapadas to mahajanapadas: a schematic map (rivers, no borders, not to
// scale) of small tribal lands. She drags a small land onto its neighbor, and
// only a neighbor can join, until there are 16 mahajanapadas. Then she picks
// who rules each one (a king, or an assembly), and watches Magadha grow.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  janapada: { name: 'Janapada', text: 'The land of one tribe (jana), with its villages and fields. Its chief was the rajan.' },
  mahajanapada: { name: 'Mahajanapada', text: 'A great janapada. Strong rajans took over the lands next to theirs, and some grew into big states.' },
  land: { name: 'Fertile land', text: 'Magadha’s soil, by the Ganga, was rich and wet. Farmers grew lots of rice, so there was plenty of food.' },
  rivers: { name: 'Rivers', text: 'The Ganga and the Son flowed through Magadha. They brought water, and boats carried people and goods along them.' },
  iron: { name: 'Iron', text: 'There were iron mines in the hills nearby. Iron made strong tools for farming, and weapons too.' },
  elephants: { name: 'Elephants', text: 'Wild elephants lived in Magadha’s forests. They were caught and trained for its army.' },
};

// Positions on a 760 × 560 map. seed is the land that waits; extra is the
// neighbor she drags onto it. Republics were real gana-sanghas.
const LANDS = [
  { id: 'kamboja', name: 'Kamboja', seed: [70, 55], extra: [30, 110] },
  { id: 'gandhara', name: 'Gandhara', seed: [140, 110], extra: [160, 165] },
  { id: 'kuru', name: 'Kuru', seed: [270, 150], extra: [250, 98] },
  { id: 'panchala', name: 'Panchala', seed: [365, 160], extra: [385, 108] },
  { id: 'matsya', name: 'Matsya', seed: [200, 250], extra: [150, 270] },
  { id: 'shurasena', name: 'Shurasena', seed: [290, 225], extra: [255, 292] },
  { id: 'kosala', name: 'Kosala', seed: [470, 195], extra: [440, 145] },
  { id: 'malla', name: 'Malla', seed: [555, 160], extra: [560, 105], republic: true },
  { id: 'vajji', name: 'Vajji (Vrijji)', seed: [640, 210], extra: [690, 168], republic: true },
  { id: 'kashi', name: 'Kashi', seed: [525, 250], extra: [478, 272] },
  { id: 'vatsa', name: 'Vatsa', seed: [410, 325], extra: [355, 318] },
  { id: 'magadha', name: 'Magadha', seed: [630, 335], extra: [585, 385] },
  { id: 'anga', name: 'Anga', seed: [705, 320], extra: [728, 378] },
  { id: 'chedi', name: 'Chedi', seed: [400, 400], extra: [455, 395] },
  { id: 'avanti', name: 'Avanti', seed: [250, 395], extra: [195, 405] },
  { id: 'assaka', name: 'Assaka', seed: [330, 500], extra: [270, 515] },
];
const byId = Object.fromEntries(LANDS.map((l) => [l.id, l]));
// Magadha’s clues sit around it once all 16 are made.
const CLUES = [
  { part: 'land', icon: '🌾', at: [565, 360] },
  { part: 'rivers', icon: '⛵', at: [575, 298] },
  { part: 'iron', icon: '⛏️', at: [560, 420] },
  { part: 'elephants', icon: '🐘', at: [675, 395] },
];
// Who Magadha took over, in turn.
const SWALLOWED = ['anga', 'kashi', 'kosala', 'vajji'];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const tokensEl = $('tokens');

const lesson = createLesson({
  topic: 'janapadas',
  parts: PARTS,
  stageEl,
  greeting: 'Each little hut is a tribe’s land. Drag one onto its neighbor to join them!',
  allPartsLine: 'You know every clue on the map!',
  doneLine: 'Every star! You could draw the map of 600 BCE yourself! 👑',
});
const { cello, complete } = lesson;

const rules = { neighbors: true };
let paused = false;
let state;
const wait = (ms) => new Promise((done) => {
  const tick = () => (paused ? setTimeout(tick, 200) : setTimeout(done, ms));
  tick();
});

const pos = ([x, y]) => `left: ${(x / 760) * 100}%; top: ${(y / 560) * 100}%`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function newMap() {
  state = {
    formed: new Set(),
    // A far join that hasn't broken away yet: { piece, spot }
    stray: null,
    form: Object.fromEntries(LANDS.map((l) => [l.id, l.republic ? 'assembly' : 'king'])),
    rulers: Object.fromEntries(LANDS.map((l) => [l.id, 1])),
    selected: null,
    grown: 0,
    growing: false,
  };
  draw();
  select(null);
}

function draw() {
  const { formed, grown } = state;
  const gone = new Set(SWALLOWED.slice(0, grown));
  const magadhaBadge = state.form.magadha === 'king' ? '👑' : '🗳️';
  tokensEl.innerHTML = LANDS.map((l) => {
    const made = formed.has(l.id);
    const eaten = gone.has(l.id) || (l.id === 'magadha' && grown > 0);
    const badge = state.form[l.id] === 'king' ? '👑' : '🗳️';
    const seed = `<button class="janapadas-land-token janapadas-seed${made ? ' made' : ''}${eaten ? ' eaten' : ''}${state.selected === l.id ? ' selected' : ''}" data-spot="${l.id}" style="${pos(l.seed)}" aria-label="${made ? l.name : 'A janapada'}">
      ${made ? `<span class="janapadas-badge" aria-hidden="true">${eaten ? magadhaBadge : badge}</span><span class="janapadas-label">${eaten ? 'Magadha' : l.name}</span>` : '<span aria-hidden="true">🛖</span>'}
    </button>`;
    const extra = made ? '' : `<button class="janapadas-land-token janapadas-extra" data-piece="${l.id}" style="${pos(l.extra)}" aria-label="A janapada next to it"><span aria-hidden="true">🛖</span></button>`;
    return seed + extra;
  }).join('') + (formed.size === 16 ? CLUES.map((c) => `<span class="janapadas-clue" data-part="${c.part}" style="${pos(c.at)}" aria-label="${PARTS[c.part].name}">${c.icon}</span>`).join('') : '');
  $('count').textContent = `Mahajanapadas: ${formed.size} of 16`;
  $('grow').disabled = formed.size < 16 || state.growing || grown >= SWALLOWED.length;
}

// ---------- Joining ----------

createDrag({
  root: $('map'),
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => {
    if (state.formed.has(spot.dataset.spot) || state.stray) return false;
    return !rules.neighbors || piece.dataset.piece === spot.dataset.spot;
  },
  onRefuse: (piece, spot) => {
    if (state.stray) return;
    if (state.formed.has(spot.dataset.spot)) {
      cello.say(`${byId[spot.dataset.spot].name} is already a mahajanapada. Join one of the little huts.`, { ms: 4000 });
      return;
    }
    const far = dist(byId[piece.dataset.piece].extra, byId[spot.dataset.spot].seed) > 150;
    cello.say(far
      ? 'Those two lands are far apart! Only neighbors can join.'
      : 'Close! But this land is joining the hut right next to it. Look for the nearest one.', { mood: 'wow', ms: 4500 });
  },
  onDrop: (piece, spot) => {
    const from = piece.dataset.piece;
    const to = spot.dataset.spot;
    if (from !== to) {
      strayJoin(piece, spot);
      return;
    }
    state.formed.add(to);
    draw();
    const n = state.formed.size;
    if (complete('join')) cello.say(`Two tribes’ lands became one: ${byId[to].name}! It’s a mahajanapada, a great janapada.`, { ms: 5000 });
    else if (n === 16) {
      complete('sixteen');
      cello.say('All 16 mahajanapadas! By about 600 BCE, the map looked like this. Now look at Magadha’s clues…', { mood: 'wow', ms: 7000 });
    } else cello.say(`${byId[to].name}! That’s ${n} of 16.`, { important: false });
  },
});

// With the rule off: the far land joins, but can’t be held, and breaks away.
async function strayJoin(piece, spot) {
  state.stray = { piece: piece.dataset.piece, spot: spot.dataset.spot };
  const a = byId[piece.dataset.piece].extra;
  const b = byId[spot.dataset.spot].seed;
  piece.style.left = `${(b[0] / 760) * 100}%`;
  piece.style.top = `${(b[1] / 560) * 100}%`;
  piece.classList.add('stray');
  cello.say('Joined! But it’s far away, with other lands in between. Hard to reach, hard to keep…', { mood: 'wow', ms: 4500 });
  const map = state;
  await wait(2200);
  if (map !== state) return;
  piece.style.left = `${(a[0] / 760) * 100}%`;
  piece.style.top = `${(a[1] / 560) * 100}%`;
  piece.classList.remove('stray');
  state.stray = null;
  complete('far');
  cello.say('It broke away! A far land is hard to rule. That’s why lands grew by joining their neighbors.', { ms: 6000 });
}

// ---------- Who rules? ----------

function select(id) {
  state.selected = id;
  $('ruler-empty').hidden = Boolean(id);
  $('ruler-box').hidden = !id;
  tokensEl.querySelectorAll('.janapadas-seed').forEach((el) => el.classList.toggle('selected', el.dataset.spot === id));
  if (!id) return;
  const l = byId[id];
  const king = state.form[id] === 'king';
  $('ruler-name').textContent = l.name;
  $('ruler-form').textContent = king
    ? `👑 A monarchy: a king rules, and his son comes next.${l.republic ? ' (Really, it was a republic!)' : ''}`
    : `🗳️ A republic (gana-sangha): an assembly chooses the chief.${l.republic ? ' It really was one!' : ' (Really, it had a king.)'}`;
  $('make-king').setAttribute('aria-pressed', String(king));
  $('make-assembly').setAttribute('aria-pressed', String(!king));
  $('ruler-story').textContent = '';
}

tokensEl.addEventListener('click', (e) => {
  const seed = e.target.closest('.janapadas-seed');
  if (!seed || !state.formed.has(seed.dataset.spot) || SWALLOWED.slice(0, state.grown).includes(seed.dataset.spot)) return;
  const id = seed.dataset.spot;
  select(id);
  $('ruler').scrollIntoView({ block: 'center' });
  if (byId[id].republic) {
    if (complete('republic')) cello.say(`${byId[id].name} was a republic! Its leading men met in an assembly and chose the chief. Women and workers couldn’t take part.`, { mood: 'wow', ms: 7000 });
    else cello.say(`${byId[id].name}: a republic, run by an assembly.`, { important: false });
  }
});

function setForm(form) {
  const id = state.selected;
  if (!id) return;
  state.form[id] = form;
  state.switched = state.switched ?? new Set();
  if (form === 'assembly' && !byId[id].republic) state.switched.add(id);
  else state.switched.delete(id);
  draw();
  select(id);
}
$('make-king').addEventListener('click', () => setForm('king'));
$('make-assembly').addEventListener('click', () => setForm('assembly'));

$('next-ruler').addEventListener('click', () => {
  const id = state.selected;
  if (!id) return;
  state.rulers[id] += 1;
  const n = state.rulers[id];
  if (state.form[id] === 'king') {
    $('ruler-story').textContent = `The king grew old. His son became king number ${n}. No one else could have a turn.`;
    if (complete('king')) cello.say('In a monarchy, the crown passed from father to son. The people didn’t choose.', { ms: 5000 });
  } else {
    $('ruler-story').textContent = `The assembly met and talked. They chose chief number ${n} from among themselves.`;
    if (state.switched?.has(id) && complete('switch')) cello.say('Now the assembly chooses, not the king’s family. That’s a republic!', { mood: 'wow', ms: 5000 });
  }
});

// ---------- Magadha grows ----------

$('grow').addEventListener('click', async () => {
  if (state.formed.size < 16 || state.growing) return;
  state.growing = true;
  const map = state;
  draw();
  cello.say('Magadha’s kings took over their neighbors, one by one…', { ms: 4000 });
  while (state.grown < SWALLOWED.length) {
    await wait(900);
    if (map !== state) return;
    state.grown += 1;
    if (state.selected && SWALLOWED.slice(0, state.grown).includes(state.selected)) select(null);
    draw();
  }
  state.growing = false;
  draw();
  complete('grow');
  cello.say('Anga, Kashi, Kosala, and the Vajjis all became part of Magadha. Tap the clues around it to see why it grew so strong!', { mood: 'wow', ms: 7000 });
});

// ---------- The rest of the panel ----------

bindToggle('rule-neighbors', (on) => {
  rules.neighbors = on;
  cello.say(on
    ? 'Back to the rule: only neighbors can join.'
    : 'No rule now. Try joining a little hut to a land far away!', { mood: on ? 'happy' : 'wow', ms: 4500 });
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

$('reset').addEventListener('click', () => {
  newMap();
  cello.say('Back to lots of little tribal lands.', { important: false });
});

newMap();
