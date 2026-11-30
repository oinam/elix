// The long walk: she leads a herd of cattle and horses across a schematic map
// (no borders, not to scale), from the grasslands north of the Black and
// Caspian Seas, through Central Asia and a mountain pass, to the land of seven
// rivers, and later the Ganga plains. The rule is that herds follow the grass:
// the herd can only move once the grass it stands on has dried, and only to
// the next green patch. Switch off "Grass dries" and there's no reason to go.
// Each move is a new generation, never one trip. By the seven rivers, people
// already live there, and the two groups learn from each other.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  steppe: { name: 'Grasslands (steppes)', text: 'Wide, flat lands of grass north of the Black and Caspian Seas. Historians think the herders’ story starts here.' },
  herd: { name: 'Cattle and horses', text: 'Cattle gave milk, butter, and meat, and a big herd meant a rich family. Historians think these herders brought horses and horse-drawn chariots, which were rare in India before.' },
  pass: { name: 'Mountain pass', text: 'The Hindu Kush mountains are high and snowy. People and herds crossed them through low gaps called passes, in the northwest.' },
  rivers: { name: 'Land of seven rivers', text: 'The herders’ oldest songs, in the Rig Veda, call this land Sapta Sindhu: the land of seven rivers, around the Indus. Historians think they settled here about 1500 BCE.' },
  locals: { name: 'People already here', text: 'People lived here long before the herders came. Some of their ancestors had lived in the great Indus cities, and they knew how to farm with a plough.' },
  plain: { name: 'River plains', text: 'Later, from about 1000 BCE, historians think people spread east onto the wide plains of the Ganga. They cleared forests to make farms.' },
};

// The patches of grass, in order along the way. era is what the bar says when
// the herd gets there.
const PATCHES = [
  { era: 'Long ago, on the grasslands' },
  { era: 'Still on the grasslands' },
  { era: 'Many lifetimes later, in Central Asia' },
  { era: 'Later still, in the mountains' },
  { era: 'Historians think: about 1500 BCE' },
  { era: 'Historians think: about 1000 BCE and after' },
];
const LAST = PATCHES.length - 1;
const LUSH = 3; // grass levels: 3 lush, 2 and 1 thinning, 0 dry
const GRASS_WORDS = ['dry', 'thin', 'getting thin', 'green'];
const SEASON_MS = 3500;

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const mapEl = $('map');
const herdEl = $('herd');
const spotEl = (key) => mapEl.querySelector(`[data-spot="${key}"]`);

const lesson = createLesson({
  topic: 'migration',
  parts: PARTS,
  stageEl,
  greeting: 'You’re a herder, long ago. When the grass dries up, lead your herd to fresh green grass!',
  allPartsLine: 'You know the whole map! That’s a long, long walk.',
  doneLine: 'Every star! You followed the grass all the way, over many lifetimes. 🐄',
});
const { cello, complete } = lesson;

let rules = { dry: true };
let paused = false;
let walk; // { at, gen, grass: [], trail: [], gave, got, mixed }
let seasonTimer = null;

function newWalk() {
  walk = {
    at: 0,
    gen: 1,
    grass: PATCHES.map(() => LUSH),
    trail: [0],
    gave: false,
    got: false,
    mixed: false,
  };
  $('meet').hidden = true;
  $('word').hidden = true;
  $('give-horse').disabled = false;
  $('get-plough').disabled = false;
  draw();
}

// ---------- Drawing ----------

const pointOf = (i) => {
  const el = spotEl(i);
  return [parseFloat(el.style.left), (parseFloat(el.style.top) * 70) / 100];
};

function draw() {
  PATCHES.forEach((_, i) => {
    const el = spotEl(i);
    el.dataset.grass = walk.grass[i];
    el.classList.toggle('here', i === walk.at);
    el.classList.toggle('visited', walk.trail.includes(i) && i !== walk.at);
  });
  const here = spotEl(walk.at);
  herdEl.style.left = here.style.left;
  herdEl.style.top = here.style.top;
  herdEl.dataset.grass = walk.grass[walk.at];
  $('trail').setAttribute('points', walk.trail.map((i) => pointOf(i).join(',')).join(' '));
  const g = walk.grass[walk.at];
  $('grass-word').textContent = GRASS_WORDS[g];
  $('grass-meter').style.setProperty('--level', g / LUSH);
  $('grass-meter').dataset.grass = g;
  $('gen').textContent = `Generation ${walk.gen}`;
  $('era').textContent = PATCHES[walk.at].era;
  $('season').disabled = paused;
}

// ---------- Seasons: the grass dries where the herd eats ----------

function dryOnce({ quiet = false } = {}) {
  if (!rules.dry) {
    if (!quiet) cello.say('No dry season now. The grass stays green all year round.', { ms: 3500 });
    return;
  }
  const g = walk.grass[walk.at];
  if (g === 0) {
    if (!quiet) cello.say(walk.at === LAST ? 'This is the end of the map. Press Start again for a new walk!' : 'The grass is all gone. Lead the herd to fresh green grass!', { ms: 3500 });
    return;
  }
  walk.grass[walk.at] = g - 1;
  draw();
  if (g - 1 === 0 && walk.at < LAST) {
    cello.say(walk.at === 4 && !walk.mixed
      ? 'The grass is gone. But first, say hello to your new neighbors!'
      : 'The grass is all eaten. Time to find fresh grass!', { important: false });
  }
}

function tick() {
  if (!paused && rules.dry && walk.at < LAST) dryOnce({ quiet: true });
}

function startSeasons() {
  clearInterval(seasonTimer);
  seasonTimer = setInterval(tick, SEASON_MS);
}

// ---------- Moving the herd ----------

let refusal = '';
function canMove(piece, spot) {
  const key = spot.dataset.spot;
  const to = Number(key);
  if (key === 'peak') {
    refusal = 'Too high! Up on the snowy peaks there’s no grass at all. Look for the low gap, the pass.';
    return false;
  }
  if (to === walk.at) {
    refusal = '';
    return false;
  }
  if (!rules.dry) {
    refusal = 'Why leave? The grass here never dries, so the herd has all it needs. No reason to move!';
    complete('nodry');
    return false;
  }
  if (to < walk.at) {
    refusal = 'The herd ate that grass already. Look for fresh green grass ahead.';
    return false;
  }
  if (walk.grass[walk.at] > 0) {
    refusal = 'There’s still grass here! Herders stay while there’s grass. Wait for the dry season.';
    complete('stay');
    return false;
  }
  if (to > walk.at + 1) {
    refusal = 'That’s too far for one go. Herds move a little at a time, to the next green patch.';
    return false;
  }
  if (to === LAST && !walk.mixed) {
    refusal = 'Wait! Say hello to the people already living by the seven rivers first.';
    return false;
  }
  return true;
}

const ARRIVALS = [
  '',
  'Fresh grass! Your children will grow up here.',
  'Central Asia! Your grandchildren lead the herd now.',
  'Through the pass! The snowy peaks were too high, but the gap is just right.',
  'The land of seven rivers! Look, people already live here.',
  'The wide Ganga plains! People cleared forests here and farmed.',
];

createDrag({
  root: mapEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: canMove,
  onRefuse: () => { if (refusal) cello.say(refusal, { mood: 'wow', ms: 5000 }); },
  onDrop: (piece, spot) => {
    const to = Number(spot.dataset.spot);
    walk.at = to;
    walk.gen += 1;
    walk.trail.push(to);
    walk.grass[to] = LUSH;
    draw();
    startSeasons(); // a full season on fresh grass
    if (to === 3) complete('pass');
    if (to === 4) {
      $('meet').hidden = false;
      complete('rivers');
    }
    if (to === LAST) complete('plain');
    if (complete('move')) cello.say('Fresh grass! Many years pass here. Now it’s your children’s turn to lead.', { ms: 5000 });
    else cello.say(ARRIVALS[to], { ms: 4500 });
  },
});

// ---------- Meeting the people already here ----------

function maybeMixed() {
  if (!walk.gave || !walk.got || walk.mixed) return;
  walk.mixed = true;
  $('word').hidden = false;
  complete('mix');
  cello.say('The two groups mixed, and learned from each other. Even the word for plough, langala, came from here!', { mood: 'wow', ms: 7000 });
}

$('give-horse').addEventListener('click', () => {
  if (walk.at !== 4) return;
  walk.gave = true;
  $('give-horse').disabled = true;
  cello.say('Horses! They were rare here before. The newcomers kept horses, and hitched them to chariots.', { ms: 5000 });
  maybeMixed();
});

$('get-plough').addEventListener('click', () => {
  if (walk.at !== 4) return;
  walk.got = true;
  $('get-plough').disabled = true;
  cello.say('A plough! The farmers here had used one for a very long time. The herders learned to farm too.', { ms: 5000 });
  maybeMixed();
});

// ---------- The panel ----------

$('season').addEventListener('click', () => {
  dryOnce();
  startSeasons();
});

bindToggle('rule-dry', (on) => {
  rules.dry = on;
  if (on) {
    cello.say('The dry seasons are back. Herds follow the grass again.', { ms: 4000 });
  } else {
    walk.grass[walk.at] = LUSH;
    cello.say('Now the grass stays green all year. Try moving the herd. Will they want to go?', { mood: 'wow', ms: 5000 });
  }
  draw();
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
  draw();
});

$('reset').addEventListener('click', () => {
  newWalk();
  startSeasons();
  cello.say('A new walk, from the grasslands. Watch the grass!', { important: false });
});

newWalk();
startSeasons();
