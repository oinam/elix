// Timeline: BCE years count down toward 1 CE, which is the hard part. First a
// number line she slides along, where the BCE number shrinks as time moves
// on. Then she drags events onto a timeline, and a spot takes an event only if
// it fits: older things above, newer things below. Switch the order rule off,
// and the story gets mixed up.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindSlider, bindToggle } from './controls.js';

const PARTS = {
  bce: { name: 'BCE', text: 'Before Common Era: the years before 1 CE. They count down, so a bigger number is longer ago. It’s the same as BC.' },
  ce: { name: 'CE', text: 'Common Era: the years from 1 CE on. They count up, like this year. It’s the same as AD.' },
  zero: { name: 'No year 0', text: 'The count goes 2 BCE, 1 BCE, then 1 CE. There’s no year 0 in between!' },
  about: { name: 'About', text: 'For things this old, no one wrote the date down. Historians work it out from clues, so they say “about”.' },
  century: { name: 'Century', text: 'A hundred years. The 500s BCE are the years 599 BCE down to 500 BCE.' },
};

// Years are signed: −1900 is 1900 BCE. from ≤ to. key is the year used to
// count the years between two events.
const EVENTS = [
  { id: 'indus', short: 'the Indus cities fading', icon: '🏙️', name: 'The Indus cities fade', when: 'about 1900 BCE', from: -1900, to: -1900, key: 1900 },
  { id: 'rigveda', short: 'the Rig Veda', icon: '📜', name: 'The Rig Veda is composed', when: 'about 1500 to 1200 BCE', from: -1500, to: -1200, key: 1500 },
  { id: 'iron', short: 'iron tools spreading', icon: '⚒️', name: 'Iron tools spread in the north', when: 'about 1200 to 1000 BCE (historians still discuss it)', from: -1200, to: -1000, key: 1200 },
  { id: 'maha', short: 'the 16 mahajanapadas', icon: '👑', name: 'There are 16 mahajanapadas', when: 'by about 600 BCE', from: -600, to: -600, key: 600 },
  { id: 'bimbisara', short: 'Bimbisara', icon: '🐘', name: 'Magadha grows under King Bimbisara', when: 'about 540 BCE', from: -540, to: -540, key: 540 },
  { id: 'buddha', short: 'the Buddha and Mahavira', icon: '🪷', name: 'The Buddha and Mahavira live and teach', when: 'the 500s BCE, by tradition; many historians now say a bit later', from: -599, to: -400, key: 500 },
  { id: 'chandragupta', short: 'Chandragupta Maurya', icon: '🏰', name: 'Chandragupta Maurya becomes king', when: 'about 321 BCE', from: -321, to: -321, key: 321 },
  { id: 'ashoka', short: 'Ashoka', icon: '🦁', name: 'Ashoka comes to the throne', when: 'about 268 BCE', from: -268, to: -268, key: 268 },
];
const byId = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
// A is surely before B when A has ended by the time B starts.
const before = (a, b) => a.to <= b.from;

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');

const lesson = createLesson({
  topic: 'historytimeline',
  parts: PARTS,
  stageEl,
  greeting: 'Let’s travel through time! Slide along the years first.',
  allPartsLine: 'You know all the time words!',
  doneLine: 'Every star! You’re a real time traveler! ⏳',
});
const { cello, complete } = lesson;

const rules = { order: true };
let paused = false;
let placed; // ids, top (oldest) to bottom
let picked; // ids tapped on the timeline, to count between
let slid; // the oldest year she started sliding from

// ---------- 1. The number line ----------

const MIN = -2000;
const MAX = 300;
const at = (year) => ((year - MIN) / (MAX - MIN)) * 100;
const yearText = (v) => (v < 0 ? `${-v} BCE` : v === 0 ? '1 CE' : `${v} CE`);

function drawTicks() {
  $('ticks').innerHTML = [-2000, -1500, -1000, -500, 0, 300]
    .map((y) => `<span style="left: ${at(y)}%">${y === 0 ? '1 CE' : yearText(y)}</span>`).join('');
  document.querySelector('.historytimeline-zero').style.left = `${at(0)}%`;
}

function drawDots() {
  $('dots').innerHTML = placed.map((id) => {
    const e = byId[id];
    return `<span style="left: ${at((e.from + e.to) / 2)}%" title="${e.name}">${e.icon}</span>`;
  }).join('');
}

let lastYear = MIN;
bindSlider('year', yearText, (v) => {
  $('marker').style.left = `${at(v)}%`;
  if (slid === undefined) return; // the first call, on load
  if (v <= -1500) slid = true;
  let note = '';
  if (v < 0 && v > lastYear) note = `${-v} BCE: the number got smaller, but time moved forward!`;
  else if (v < 0 && v < lastYear) note = `${-v} BCE: going back, so the number grows.`;
  else if (v === 0) note = '1 BCE, then 1 CE. There’s no year 0!';
  else note = `${v} CE: now the numbers grow as time moves on, like today.`;
  $('year-note').textContent = note;
  if (slid === true && v >= -500 && v < 0 && complete('slide')) {
    cello.say('2000, 1500, 1000, 500… In BCE, the numbers shrink as time goes on. It’s a countdown to 1 CE!', { mood: 'wow', ms: 6000 });
  }
  if (v >= 0 && complete('zero')) cello.say('You crossed into CE! From here on, the years count up.', { ms: 4500 });
  lastYear = v;
});
slid = false;

// ---------- 2 and 3. Events and the timeline ----------

function drawCards() {
  const left = EVENTS.filter((e) => !placed.includes(e.id));
  // A fixed jumble, so they don’t arrive in order.
  const order = ['maha', 'ashoka', 'indus', 'buddha', 'iron', 'chandragupta', 'rigveda', 'bimbisara'];
  left.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  $('cards').innerHTML = left.map((e) => `<button class="historytimeline-card" data-piece="${e.id}">
      <span class="historytimeline-icon" aria-hidden="true">${e.icon}</span>
      <span><b>${e.name}</b><small>${e.when}</small></span>
    </button>`).join('') || '<p class="historytimeline-done">All placed! 🎉</p>';
}

function drawList() {
  const gap = (i) => `<li class="historytimeline-spot"><button class="historytimeline-drop" data-spot="${i}" aria-label="Put an event here">＋ Put it here</button></li>`;
  const sorted = placed.every((id, i) => i === 0 || !before(byId[id], byId[placed[i - 1]]));
  $('list').innerHTML = gap(0) + placed.map((id, i) => {
    const e = byId[id];
    const wrong = i > 0 && before(e, byId[placed[i - 1]]);
    return `<li class="historytimeline-event${wrong ? ' wrong' : ''}${picked.includes(id) ? ' picked' : ''}">
      <button class="historytimeline-placed" data-event="${id}">
        <span class="historytimeline-icon" aria-hidden="true">${e.icon}</span>
        <span><b>${e.name}</b><small>${e.when}</small></span>
      </button></li>${gap(i + 1)}`;
  }).join('');
  $('list').classList.toggle('mixed', !sorted);
  return sorted;
}

function draw() {
  drawCards();
  const sorted = drawList();
  drawDots();
  return sorted;
}

// The event above the gap, and the one below it.
const around = (gap) => [byId[placed[gap - 1]], byId[placed[gap]]];

createDrag({
  root: $('scene'),
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => {
    if (!rules.order) return true;
    const e = byId[piece.dataset.piece];
    const [up, down] = around(Number(spot.dataset.spot));
    return !(up && before(e, up)) && !(down && before(down, e));
  },
  onRefuse: (piece, spot) => {
    const e = byId[piece.dataset.piece];
    const [up, down] = around(Number(spot.dataset.spot));
    const clash = up && before(e, up) ? up : down;
    const when = (x) => x.when.split(';')[0];
    const name = e.short[0].toUpperCase() + e.short.slice(1);
    cello.say(clash === up
      ? `${name} (${when(e)}) came before ${clash.short} (${when(clash)}). It goes higher up!`
      : `${name} (${when(e)}) came after ${clash.short} (${when(clash)}). It goes lower down!`, { mood: 'wow', ms: 6500 });
    complete('wrong');
  },
  onDrop: (piece, spot) => {
    const id = piece.dataset.piece;
    placed.splice(Number(spot.dataset.spot), 0, id);
    picked = [];
    const sorted = draw();
    if (!sorted) {
      complete('norule');
      cello.say('Uh-oh! Now the story is mixed up. A timeline only makes sense in order.', { mood: 'wow', ms: 5000 });
      return;
    }
    if (complete('first')) cello.say('On the timeline! Older things go above, newer things below.', { ms: 4500 });
    else if (placed.length === EVENTS.length) {
      complete('all');
      cello.say('All 8, in order! About 1,600 years of history, from the Indus cities to Ashoka.', { mood: 'wow', ms: 6000 });
    } else cello.say(`${placed.length} of 8!`, { important: false });
  },
});

// Tap two placed events: the years between them.
$('list').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-event]');
  if (!btn) return;
  const id = btn.dataset.event;
  picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id].slice(-2);
  drawList();
  if (picked.length < 2) {
    $('gap').textContent = `${byId[id].name}: ${byId[id].when}. Now tap another one.`;
    return;
  }
  const [a, b] = picked.map((p) => byId[p]).sort((x, y) => y.key - x.key);
  const years = a.key - b.key;
  $('gap').textContent = years === 0
    ? `${a.short[0].toUpperCase()}${a.short.slice(1)} and ${b.short} were at about the same time.`
    : `From about ${a.key} BCE to about ${b.key} BCE: ${a.key} − ${b.key} = about ${years.toLocaleString('en-IN')} years.`;
  if (years > 0 && complete('between')) cello.say('In BCE, take the smaller number from the bigger one. That’s how many years apart they are!', { ms: 6000 });
});

// ---------- The rest of the panel ----------

bindToggle('rule-order', (on) => {
  rules.order = on;
  $('rule-text').textContent = on
    ? 'A spot takes an event only if it fits: older things above it, newer things below it.'
    : 'No rule now: any spot takes any event.';
  cello.say(on
    ? 'The order rule is back. Events must fit between older and newer ones.'
    : 'No order rule now. Drop an event anywhere, and see what happens to the story.', { mood: on ? 'happy' : 'wow', ms: 4500 });
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

function newTimeline() {
  placed = [];
  picked = [];
  $('gap').textContent = 'Tap two events on the timeline to count the years between them.';
  draw();
}

$('reset').addEventListener('click', () => {
  newTimeline();
  cello.say('An empty timeline. Let’s put history back in order!', { important: false });
});

drawTicks();
newTimeline();
