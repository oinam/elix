// Fix the neighborhood: a walk around Green Park colony (Task 1 in the book,
// played). She spots each problem, says whether it's public or private
// property, and sends the helper whose job it is. The rule she can switch off
// is everyone doing their part: in "It's not my job" mode, no one fixes
// anything, and the problems pile up.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  public: { name: 'Public property', text: 'Things that belong to everyone: parks, roads, buses, trains, schools, and hospitals. We all share them, so we all look after them.' },
  private: { name: 'Private property', text: 'Things that belong to a person or a family, like their books, clothes, TV, or gate. Looking after them is their own job.' },
  civic: { name: 'Civic-minded citizen', text: 'Someone who cares for the people and places around them. They don’t litter or waste water, and they speak up when something needs fixing.' },
  rwa: { name: 'Residents’ association', text: 'Neighbors in a colony often team up as a residents’ welfare association (RWA). They choose leaders, collect a little money, and look after shared things, like the park.' },
  municipal: { name: 'Municipal corporation', text: 'The local government of a big city. It looks after drains, streetlights, and trash. In some cities, a water board runs the water pipes.' },
  neighbor: { name: 'Good neighbor', text: 'Know the people who live near you. Be polite, help when someone needs it, and never do anything that upsets or harms them.' },
};

const HELPERS = {
  kids: 'you and your friends',
  rwa: 'the residents’ association',
  city: 'the municipal corporation',
  family: 'the family',
};

// owner: 'public', 'private', or 'person' (a neighbor isn't property).
// helpers: who can fix it. no: why each other helper can't. worse: what
// piles up when no one does anything.
const PROBLEMS = [
  { id: 'swing', pic: '🛝', place: 'Colony park', problem: 'The swing’s chain is broken.', owner: 'public', helpers: ['rwa', 'city'],
    fixed: 'The swing is fixed. Wheee!', worse: '🕸️',
    no: { kids: 'A broken swing can hurt you. Tell a grown-up, and send the people who look after the park.', family: 'No one family owns the park. It’s shared by everyone.' } },
  { id: 'litter', pic: '🗑️', place: 'Bin corner', problem: 'Litter all around the bin.', owner: 'public', helpers: ['kids', 'rwa'],
    fixed: 'Litter in the bin, and the corner is clean!', worse: '🥤',
    no: { city: 'The city empties the big bins, but this litter is right here. Who could pick it up today?', family: 'This corner belongs to everyone, not one family.' } },
  { id: 'tap', pic: '🚰', place: 'Public tap', problem: 'The tap leaks, and clean water runs away.', owner: 'public', helpers: ['city'],
    fixed: 'The pipe is fixed. Not a drop wasted!', worse: '💦',
    no: { kids: 'Pipes need a plumber. Tell a grown-up, and call the city.', rwa: 'This tap is on the city’s water pipe. Who looks after the city’s pipes?', family: 'A public tap is for everyone, not one family.' } },
  { id: 'drain', pic: '🕳️', place: 'Street drain', problem: 'The drain is blocked, and dirty water spills out.', owner: 'public', helpers: ['city'],
    fixed: 'The drain is clear. No more puddles!', worse: '🦟',
    no: { kids: 'Stay away from dirty drain water! Tell a grown-up, and call the city.', rwa: 'This big drain runs under the whole street. Who cleans the city’s drains?', family: 'The drain runs past every house. It isn’t one family’s.' } },
  { id: 'light', pic: '💡', place: 'Main road', problem: 'The streetlight stays dark at night.', owner: 'public', helpers: ['city'],
    fixed: 'The streetlight shines again. The road is safe at night.', worse: '⚠️',
    no: { kids: 'Never touch electric wires! Tell a grown-up, and call the city.', rwa: 'This light is on the main road, not inside the colony. Who looks after city streetlights?', family: 'The road belongs to everyone, not one family.' } },
  { id: 'monument', pic: '🏛️', place: 'Old stone gate', problem: 'Someone scribbled on the old monument.', owner: 'public', helpers: ['kids'],
    fixed: 'You told a grown-up, who reported it. Experts cleaned the stone, gently.', worse: '✏️',
    no: { rwa: 'Old stone needs expert care, not a scrub. Who can start by telling a grown-up?', city: 'Old monuments need expert care. Someone has to tell a grown-up first. Who saw it?', family: 'Monuments belong to everyone. They show us our past.' } },
  { id: 'aunty', pic: '👵', place: 'Lane by the shop', problem: 'Kamala Aunty has heavy shopping bags.', owner: 'person', helpers: ['kids'],
    fixed: 'You carried the bags together. Kamala Aunty smiles!', worse: '😟',
    no: { rwa: 'This doesn’t need a meeting, just a good neighbor. Who’s nearby right now?', city: 'This doesn’t need the city, just a good neighbor. Who’s nearby right now?', family: 'Her family is far away today. Who’s nearby right now?' } },
  { id: 'gate', pic: '🚪', place: 'The Boses’ house', problem: 'The Bose family’s gate is hanging off.', owner: 'private', helpers: ['family'],
    fixed: 'The Bose family fixed their own gate.', worse: '🍂',
    no: { kids: 'That gate belongs to the Bose family. Looking after it is their job.', rwa: 'That gate belongs to the Bose family, not the colony. Whose job is it?', city: 'The city looks after public things. This gate is the Bose family’s own.' } },
];

// In "It's not my job" mode, everyone has a reason.
const SHRUGS = {
  kids: 'You think, “Someone else will do it.” So nobody does.',
  rwa: 'The residents’ association thinks the city will do it.',
  city: 'The city never hears about it, because nobody tells them.',
  family: 'The family thinks, “Not my job.” So it stays broken.',
};

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const sceneEl = $('scene');
const mapEl = $('map');

const lesson = createLesson({
  topic: 'neighborhood',
  parts: PARTS,
  stageEl,
  greeting: 'Let’s walk around Green Park! Tap anything that needs fixing.',
  allPartsLine: 'You know all six words. You’re a real civic-minded citizen!',
  doneLine: 'Every star! Green Park is lucky to have you! 🛝',
});
const { cello, complete } = lesson;

const byId = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));
let state; // id → { stage: 'hidden' | 'spotted' | 'sorted' | 'fixed', worse }
let spotted; // in the order she found them
let notMyJob = false;
let paused = false;
let messAtStart = 0;

const mess = () => PROBLEMS.reduce((n, p) => n + (state[p.id].stage === 'fixed' ? 0 : 1) + state[p.id].worse, 0);

// ---------- Drawing ----------

function tile(p) {
  const s = state[p.id];
  const worse = s.worse ? `<span class="neighborhood-worse" aria-label="It’s getting worse">${p.worse.repeat(s.worse)}</span>` : '';
  if (s.stage === 'hidden') {
    return `<button class="neighborhood-look" data-look="${p.id}">
      <span class="neighborhood-pic" aria-hidden="true">${p.pic}</span>
      <b>${p.place}</b><span class="neighborhood-small">🔍 Tap to look</span>${worse}</button>`;
  }
  if (s.stage === 'fixed') {
    return `<span class="neighborhood-pic" aria-hidden="true">${p.pic}</span>
      <b>✅ ${p.place}</b><span class="neighborhood-small">${p.fixed}</span>`;
  }
  const head = `<span class="neighborhood-pic" aria-hidden="true">${p.pic}</span><b>${p.place}</b><span>${p.problem}</span>${worse}`;
  if (s.stage === 'spotted') {
    return `${head}<span class="neighborhood-small">Whose is it?</span>
      <span class="neighborhood-sort">
        <button class="neighborhood-owner" data-sort="public">🏞️ Public</button>
        <button class="neighborhood-owner" data-sort="private">🏠 Private</button>
      </span>`;
  }
  const tag = { public: '🏞️ Public property', private: '🏠 Private property', person: '🤝 A neighbor' }[p.owner];
  return `${head}<span class="neighborhood-tag">${tag}</span><span class="neighborhood-small">Send a helper here!</span>`;
}

const spotHtml = (p) => `<div class="neighborhood-spot neighborhood-${state[p.id].stage}" data-spot="${p.id}">${tile(p)}</div>`;

// With an id, only that place is redrawn, so a tap on another one isn't lost.
function draw(only) {
  if (only) mapEl.querySelector(`[data-spot="${only}"]`).outerHTML = spotHtml(byId[only]);
  else mapEl.innerHTML = PROBLEMS.map(spotHtml).join('');
  $('list').innerHTML = spotted.map((id) => {
    const p = byId[id];
    return `<li class="${state[id].stage === 'fixed' ? 'neighborhood-done' : ''}">${p.pic} ${p.problem}</li>`;
  }).join('');
  $('list-empty').hidden = spotted.length > 0;
  const n = mess();
  $('mess-count').textContent = n;
  $('mess-fill').style.setProperty('--share', Math.min(n / 20, 1));
  sceneEl.classList.toggle('neighborhood-lazy', notMyJob);
}

// ---------- Looking and sorting ----------

mapEl.addEventListener('click', (e) => {
  if (drag.picked()) return; // the tap places a helper instead
  const look = e.target.closest('[data-look]');
  if (look) {
    const p = byId[look.dataset.look];
    state[p.id].stage = p.owner === 'person' ? 'sorted' : 'spotted';
    spotted.push(p.id);
    draw();
    if (spotted.length === PROBLEMS.length && complete('spot')) {
      cello.say('Your list is done: eight things that need attention. Now let’s fix them!', { mood: 'wow', ms: 5000 });
    } else if (p.owner === 'person') {
      cello.say('That’s not property, it’s a person! Good neighbors help. Who could help her?', { ms: 5000 });
    } else {
      cello.say(`Found one! ${p.problem} Is it public or private property?`, { ms: 4500 });
    }
    return;
  }
  const sort = e.target.closest('[data-sort]');
  if (sort) {
    const id = sort.closest('[data-spot]').dataset.spot;
    const p = byId[id];
    if (sort.dataset.sort !== p.owner) {
      cello.say(p.owner === 'private'
        ? 'Look again: the gate is part of the Bose family’s house. It belongs to them.'
        : 'Hmm, no one family owns this. Everyone uses it.', { ms: 4500 });
      return;
    }
    state[id].stage = 'sorted';
    draw();
    if (p.owner === 'private') {
      complete('private');
      cello.say('Yes! Their gate is private property. It belongs to the Bose family.', { ms: 4500 });
    } else {
      cello.say('Right, it’s public property. It belongs to all of us! Now, who can fix it?', { ms: 4500 });
    }
  }
});

// ---------- Sending helpers ----------

const drag = createDrag({
  root: sceneEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => !notMyJob && state[spot.dataset.spot].stage === 'sorted'
    && byId[spot.dataset.spot].helpers.includes(piece.dataset.piece),
  onRefuse: (piece, spot) => {
    const p = byId[spot.dataset.spot];
    const helper = piece.dataset.piece;
    const stage = state[p.id].stage;
    let line;
    if (stage === 'fixed') line = 'That one’s fixed already. Look for another!';
    else if (stage === 'hidden') line = 'Tap the place first, to see what’s wrong.';
    else if (stage === 'spotted') line = 'First decide: is it public or private property?';
    else if (notMyJob) line = SHRUGS[helper];
    else line = p.no[helper];
    cello.say(line, { ms: 5000 });
  },
  onDrop: (piece, spot) => {
    const p = byId[spot.dataset.spot];
    const helper = piece.dataset.piece;
    state[p.id] = { stage: 'fixed', worse: 0 };
    draw();
    if (helper === 'kids') complete('kids');
    if (helper === 'city') complete('city');
    if (PROBLEMS.every((q) => state[q.id].stage === 'fixed') && complete('all')) {
      cello.say('Everything in Green Park is fixed! When everyone does their part, the whole colony shines.', { mood: 'wow', ms: 6000 });
      return;
    }
    cello.say(`${p.fixed} Thanks to ${HELPERS[helper]}.`, { ms: 4500 });
  },
});

// ---------- “It’s not my job” ----------

// Every couple of seconds, something fixed breaks again, or a problem gets worse.
setInterval(() => {
  if (!notMyJob || paused) return;
  const fixed = PROBLEMS.filter((p) => state[p.id].stage === 'fixed');
  const open = PROBLEMS.filter((p) => state[p.id].stage !== 'fixed' && state[p.id].worse < 3);
  let changed = null;
  if (fixed.length && Math.random() < 0.5) {
    changed = fixed[Math.floor(Math.random() * fixed.length)].id;
    state[changed] = { stage: 'sorted', worse: 0 }; // she already knows whose it is
    if (!spotted.includes(changed)) spotted.push(changed);
  } else if (open.length) {
    changed = open[Math.floor(Math.random() * open.length)].id;
    state[changed].worse += 1;
  }
  if (changed) draw(changed);
  if (mess() - messAtStart >= 5 && complete('notmyjob')) {
    cello.say('Look at it pile up! When everyone waits for someone else, nothing gets fixed.', { mood: 'wow', ms: 6000 });
  }
}, 2000);

bindToggle('notmyjob', (on) => {
  notMyJob = on;
  messAtStart = mess();
  drag.cancel();
  draw();
  cello.say(on
    ? 'Now everyone says, “It’s not my job.” Wait and watch Green Park…'
    : 'Everyone does their part again. Let’s fix things up!', { mood: on ? 'wow' : 'happy', ms: 4500 });
});

// ---------- The rest of the panel ----------

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

function newWalk() {
  state = Object.fromEntries(PROBLEMS.map((p) => [p.id, { stage: 'hidden', worse: 0 }]));
  spotted = [];
  notMyJob = false;
  $('notmyjob').setAttribute('aria-pressed', 'false');
  drag.cancel();
  draw();
}

$('reset').addEventListener('click', () => {
  newWalk();
  cello.say('A fresh walk around Green Park. What needs fixing?', { important: false });
});

newWalk();
