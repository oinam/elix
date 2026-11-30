// Circles of citizenship: she stands in the middle of six circles, from home
// out to India. Jobs and rights arrive as pieces, and a circle takes a piece
// only if it belongs there (one piece, being kind, fits them all). Two circles
// can be switched off, school and city, to see what each one does for her.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  home: { name: 'Home circle', text: 'The people you live with: your smallest community. Right: to be cared for, fed, and kept safe. Duty: help out at home, and be kind to your family.' },
  school: { name: 'School circle', text: 'Your class, your teachers, and your friends. Right: to learn, and in India school is free for every child from 6 to 14. Duty: follow class rules, and let others learn too.' },
  neighborhood: { name: 'Neighborhood circle', text: 'The people who live near you, in your colony or village. Right: to use the park and the lanes. Duty: keep them clean, and help your neighbors.' },
  city: { name: 'City circle', text: 'Your city or district. Its local government (in a big city, the municipal corporation) runs things for everyone. Right: water, streetlights, and rubbish pickup. Duty: grown-ups pay for them, and everyone saves water.' },
  state: { name: 'State circle', text: 'India has 28 states and 8 union territories. Right: at 18, you can vote for an MLA, who helps make your state’s laws. Duty: follow those laws.' },
  country: { name: 'Country circle', text: 'India! Many people are citizens from the day they’re born; others become citizens later. Right: the rights in the Constitution, like being treated equally. Duty: respect the Constitution, the flag, and the anthem.' },
};

const ALL = Object.keys(PARTS); // the circles, inside out

// fits: the circles a piece belongs in. hint: what Cello says when it's put
// somewhere else, so she knows why.
const PIECES = [
  { id: 'table', icon: '🍽️', text: 'Help set the table', fits: ['home'],
    hint: 'Setting the table helps the people you live with. Which circle is them?',
    yes: 'Yes! Helping at home is your first duty as a citizen.' },
  { id: 'rules', icon: '📏', text: 'Follow class rules', fits: ['school'],
    hint: 'Class rules are for your classroom. Which circle has your class in it?',
    yes: 'Right! Class rules help everyone at school learn.' },
  { id: 'park', icon: '🌳', text: 'Keep the park clean', fits: ['neighborhood'],
    hint: 'The park is shared by the people who live near you. Look for that circle.',
    yes: 'Yes! The park belongs to your whole neighborhood.' },
  { id: 'play', icon: '🛝', text: 'Play on the park swings', fits: ['neighborhood'],
    hint: 'That’s a right you share with your neighbors. Where is the park?',
    yes: 'That’s a right! Everyone nearby can use the park.' },
  { id: 'water', icon: '💧', text: 'Your family pays the water bill', fits: ['city'],
    hint: 'The water comes to your home, but the pipes belong to the whole city. Who sends the bill?',
    yes: 'Right! The city brings water to everyone, and families pay for it.' },
  { id: 'lights', icon: '💡', text: 'Streetlights at night', fits: ['city'],
    hint: 'Streetlights run along every road in town. Which circle looks after them?',
    yes: 'Yes! Your city or district keeps the lights on.' },
  { id: 'mla', icon: '🗳️', text: 'Vote for an MLA (at 18)', fits: ['state'],
    hint: 'An MLA works in your state’s assembly. Look for the state circle.',
    yes: 'Yes! MLAs make laws for your state. You can vote for one at 18.' },
  { id: 'mp', icon: '🗳️', text: 'Vote for an MP (at 18)', fits: ['country'],
    hint: 'An MP sits in Parliament, which makes laws for all of India.',
    yes: 'Right! MPs make laws for the whole country.' },
  { id: 'flag', icon: '🇮🇳', text: 'Respect the national flag', fits: ['country'],
    hint: 'The flag belongs to everyone in India. Which circle is that?',
    yes: 'Yes! Respecting the flag is a duty for every citizen of India.' },
  { id: 'kind', icon: '💛', text: 'Be kind and fair', fits: ALL,
    hint: 'Kindness fits anywhere. Try a circle that’s switched on!',
    yes: 'Being kind fits every circle, from your home to all of India!' },
];

// What stops when a circle is switched off.
const LOST = {
  school: ['📚 No lessons, and no teachers to ask', '⚽ No classmates to play with', '📏 No class rules, so no fair turns'],
  city: ['🚱 The taps run dry', '🗑️ Rubbish piles up in the lanes', '🌑 The streetlights go dark', '🚧 Broken roads stay broken'],
};

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const sceneEl = $('scene');

const lesson = createLesson({
  topic: 'citizenship',
  parts: PARTS,
  stageEl,
  greeting: 'You belong to lots of circles at once! Drag each piece to the circle where it fits.',
  allPartsLine: 'You know a right and a duty in every circle!',
  doneLine: 'Every star! You’re a citizen of six circles at once! 🎯',
});
const { cello, complete } = lesson;

let paused = false;
let waiting = []; // pieces still to arrive, in order
let tray = []; // pieces she can pick up
let placed = new Map(); // piece id → circle
const on = { school: true, city: true };
const byId = Object.fromEntries(PIECES.map((p) => [p.id, p]));

// ---------- Drawing ----------

function draw() {
  // Keep the pieces already in the tray, so one she has picked up stays picked.
  const trayEl = $('tray');
  trayEl.querySelectorAll('[data-piece]').forEach((b) => { if (!tray.includes(b.dataset.piece)) b.remove(); });
  trayEl.querySelector('.citizenship-empty')?.remove();
  for (const id of tray) {
    if (trayEl.querySelector(`[data-piece="${id}"]`)) continue;
    const p = byId[id];
    trayEl.insertAdjacentHTML('beforeend', `<button class="citizenship-piece" data-piece="${id}"><span aria-hidden="true">${p.icon}</span> ${p.text}</button>`);
  }
  if (!tray.length) {
    trayEl.insertAdjacentHTML('beforeend', `<span class="citizenship-empty">${placed.size === PIECES.length ? 'All placed! 🎉' : 'More coming…'}</span>`);
  }

  document.querySelectorAll('[data-slot]').forEach((slot) => {
    const ring = slot.dataset.slot;
    slot.innerHTML = [...placed].filter(([, r]) => r === ring).map(([id]) => {
      const p = byId[id];
      return `<span class="citizenship-chip" title="${p.text}"><span aria-hidden="true">${p.icon}</span> ${p.text}</span>`;
    }).join('');
  });

  document.querySelectorAll('.citizenship-ring').forEach((el) => {
    el.classList.toggle('citizenship-off', on[el.dataset.spot] === false);
  });

  const circles = ALL.filter((r) => on[r] !== false).length;
  $('count').textContent = `You’re in ${circles} circles at once. Pieces placed: ${placed.size} of ${PIECES.length}.`;

  const lost = Object.keys(LOST).filter((r) => !on[r]).flatMap((r) => LOST[r]);
  $('broken').hidden = lost.length === 0;
  $('broken-list').innerHTML = lost.map((l) => `<li>${l}</li>`).join('');
}

// ---------- Pieces arrive ----------

function arrive() {
  if (paused || tray.length >= 3 || !waiting.length) return;
  tray.push(waiting.shift());
  draw();
}
setInterval(arrive, 2500);

// ---------- Dragging ----------

const drag = createDrag({
  root: sceneEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => on[spot.dataset.spot] !== false && byId[piece.dataset.piece].fits.includes(spot.dataset.spot),
  onRefuse: (piece, spot) => {
    const ring = spot.dataset.spot;
    cello.say(on[ring] === false
      ? `The ${ring} circle is switched off right now. Switch it back on to use it.`
      : byId[piece.dataset.piece].hint, { ms: 4500 });
  },
  onDrop: (piece, spot) => {
    const id = piece.dataset.piece;
    const ring = spot.dataset.spot;
    tray = tray.filter((t) => t !== id);
    placed.set(id, ring);
    draw();
    const p = byId[id];
    if (ring === 'home') complete('home');
    if (id === 'mla') complete('state');
    if (id === 'kind') complete('kind');
    if (placed.size === PIECES.length && complete('all')) {
      cello.say('Every piece has a circle! You’re a citizen in all of them.', { mood: 'wow', ms: 5000 });
      return;
    }
    cello.say(p.yes, { ms: 4000 });
    setTimeout(arrive, 400);
  },
});

// A circle's name: tap to learn, unless she's placing a piece (then the tap
// drops the piece there instead).
document.querySelectorAll('[data-ring]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (drag.picked()) return;
    lesson.learn(btn.dataset.ring);
  });
});

// ---------- Switch a circle off ----------

function switchRing(ring, isOn) {
  on[ring] = isOn;
  if (!isOn) {
    // Its pieces come back, to place again later.
    const back = [...placed].filter(([, r]) => r === ring).map(([id]) => id);
    back.forEach((id) => placed.delete(id));
    waiting.unshift(...back);
  }
  drag.cancel();
  draw();
}

bindToggle('ring-school', (isOn) => {
  switchRing('school', isOn);
  if (isOn) cello.say('School is back! Lessons, friends, and fair turns.', { ms: 4000 });
  else {
    complete('noschool');
    cello.say('No school circle: no lessons, no teachers, and no classmates. You’d miss it!', { mood: 'wow', ms: 5500 });
  }
});

bindToggle('ring-city', (isOn) => {
  switchRing('city', isOn);
  if (isOn) cello.say('The city is back: water, lights, and rubbish pickup for everyone.', { ms: 4500 });
  else {
    complete('nocity');
    cello.say('No city circle: dry taps, dark streets, and rubbish everywhere. Even your home needs the city!', { mood: 'wow', ms: 6000 });
  }
});

// ---------- The rest of the panel ----------

bindToggle('pause', (isOn) => {
  paused = isOn;
  stageEl.classList.toggle('paused', isOn);
});

function start() {
  waiting = ['table', 'rules', 'mla', 'park', 'water', 'flag', 'play', 'lights', 'mp', 'kind'];
  tray = waiting.splice(0, 3);
  placed = new Map();
  for (const ring of ['school', 'city']) {
    on[ring] = true;
    $(`ring-${ring}`).setAttribute('aria-pressed', 'true');
  }
  drag.cancel();
  draw();
}

$('reset').addEventListener('click', () => {
  start();
  cello.say('Fresh circles! Here come the pieces.', { important: false });
});

start();
