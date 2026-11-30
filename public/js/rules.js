// A class with no rules: a school day that runs on a clock, and a game corner.
// With no rules, kids come late, eat in class, slip home early, and grab the
// dice. Each good rule she pins on the board calms one problem. Piling on silly
// rules calms nothing more, and the fun drains away. A rule she makes herself
// only sticks if it's for everyone and has a reason.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  chaos: { name: 'Chaos meter', text: 'How messy the day is. Every problem with no rule to fix it pushes it up.' },
  fun: { name: 'Fun meter', text: 'How happy the class is. Silly rules with no reason push it down.' },
  clock: { name: 'Clock', text: 'The school day, from morning to home time. Some rules are about time: when to come, when to eat, when to go.' },
  bell: { name: 'School bell', text: 'The bell tells everyone it’s time, all at once. It only helps if there’s a rule to follow it.' },
  teacher: { name: 'Teacher', text: 'She wants to teach, and she wants the class to be happy. Good rules help with both.' },
  board: { name: 'Rule board', text: 'Where the class rules go up, so everyone can see them. A rule works when everyone knows it and agrees to it.' },
};

// Good rules each fix one problem. Silly ones fix nothing and spoil the fun.
const RULES = {
  bell: { icon: '🔔', text: 'School starts at the bell', good: true,
    on: 'Ding! Now everyone comes in together, at the bell.',
    off: 'The bell rule is gone. Watch the door: kids are coming late again.' },
  lunch: { icon: '🍱', text: 'Eat at lunchtime', good: true,
    on: 'Lunchboxes stay shut in lessons. At lunchtime, everyone eats together.',
    off: 'No lunch rule, so the munching in class starts again.' },
  stay: { icon: '🏠', text: 'Stay until home time', good: true,
    on: 'No one slips out early now. Everyone goes home at home time.',
    off: 'Without that rule, kids wander home whenever they like.' },
  turns: { icon: '🎲', text: 'Take turns with the dice', good: true,
    on: 'Now Zoya and Ishaan take turns. Pass the dice to whoever’s turn it is!',
    off: 'No turns rule, so they’re grabbing the dice again.' },
  hush: { icon: '🤐', text: 'No talking, ever', good: false,
    on: 'No talking, ever? Then how do you ask a question? The fun drops.' },
  sneeze: { icon: '🤧', text: 'Raise your hand before you sneeze', good: false,
    on: 'Raise your hand to sneeze? Achoo! That rule has no good reason.' },
  nogames: { icon: '🚫', text: 'No games, ever', good: false,
    on: 'No games, ever? The game corner shuts. That’s no fun at all.' },
};
const GOOD = Object.keys(RULES).filter((k) => RULES[k].good);
const SILLY = Object.keys(RULES).filter((k) => !RULES[k].good);

const KIDS = [
  { name: 'Aditi', face: '👧' },
  { name: 'Arjun', face: '👦' },
  { name: 'Fatima', face: '👧' },
  { name: 'Joel', face: '🧒' },
  { name: 'Nima', face: '👧' },
  { name: 'Rohan', face: '👦' },
];
const SNEEZER = 3; // Joel has a cold

// The day, in 15-minute steps: 0 is 7:45, 1 is the 8:00 bell, 17 and 18 are
// lunch (12:00 to 12:30), 25 is home time (2:00).
const START = 7 * 60 + 45;
const BELL = 1;
const LUNCH = [17, 18];
const HOME = 25;
const LAST = 26;
const SNACKS = ['🍌', '🍪', '🥟', '🍎'];

// The fair-rule maker.
const WHAT = {
  bags: { text: 'put bags under the desk', why: 'so no one trips' },
  tap: { text: 'wait in line at the water tap', why: 'so everyone gets a drink' },
  books: { text: 'put books back on the shelf', why: 'so others can find them' },
};
const WHO = { all: 'Everyone', blue: 'Only kids with blue bags', s: 'Only kids whose names start with S' };

// Snakes and Ladders on a little board of 12 squares.
const JUMPS = { 3: 8, 11: 5 };
const PLAYERS = { zoya: 'Zoya', ishaan: 'Ishaan' };

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const sceneEl = $('scene');
const boardEl = $('board');
const boxEl = $('box');
const mineEl = $('mine');

const lesson = createLesson({
  topic: 'rules',
  parts: PARTS,
  stageEl,
  greeting: 'Uh-oh, this class has no rules at all! Can you help? Drag a rule onto the board.',
  allPartsLine: 'You know every part of this class! Rules, meters, and all.',
  doneLine: 'Every star! You know why rules matter, and what makes a good one. 📜',
});
const { cello, complete } = lesson;

let paused = false;
let day; // { t, kids: [{ arrive, leave, snack }] }
let game; // { pos, turn, over }
let maker; // { what, who, why }
let tookSilly = false; // she has taken a silly rule down

const on = (rule) => Boolean(boardEl.querySelector(`[data-rule="${rule}"]`));
const sillyCount = () => SILLY.filter(on).length;
const chaos = () => GOOD.filter((r) => !on(r)).length * 25;
const fun = () => 100 - sillyCount() * 30;

// ---------- Rule cards ----------

function ruleCard(key) {
  const b = document.createElement('button');
  b.className = `rules-rule${RULES[key].good ? '' : ' rules-silly'}`;
  b.dataset.piece = 'rule';
  b.dataset.rule = key;
  b.textContent = `${RULES[key].icon} ${RULES[key].text}`;
  return b;
}

function fillBox() {
  drag.cancel(); // a card picked up before is about to be replaced
  boardEl.querySelectorAll('[data-rule]').forEach((el) => { if (el !== mineEl) el.remove(); });
  boxEl.replaceChildren(...GOOD.map(ruleCard));
  $('maker-slot').append(mineEl);
}

// ---------- The school day ----------

function newDay() {
  // Without rules: most come late, and some go home early.
  const late = new Set(shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4));
  const early = new Set(shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3));
  day = {
    t: 0,
    kids: KIDS.map((_, i) => ({
      arrive: late.has(i) ? 2 + Math.floor(Math.random() * 7) : BELL,
      leave: early.has(i) ? 9 + Math.floor(Math.random() * 12) : HOME,
      snack: SNACKS[i % SNACKS.length],
    })),
  };
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function clockText(t) {
  const m = START + t * 15;
  const h = Math.floor(m / 60);
  return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')}`;
}

function drawClass() {
  const { t } = day;
  const lunchNow = LUNCH.includes(t);
  $('clock').textContent = clockText(t);
  let period = 'Lessons';
  if (t < BELL) period = 'Before school';
  else if (lunchNow) period = 'Lunchtime';
  else if (t >= HOME) period = 'Home time';
  $('period').textContent = period;

  $('desks').innerHTML = KIDS.map((kid, i) => {
    const k = day.kids[i];
    const arrive = on('bell') ? BELL : k.arrive;
    const leave = on('stay') ? HOME : k.leave;
    const here = t >= arrive && t < leave;
    let tag = '';
    let face = '🪑';
    if (here) {
      face = on('hush') ? '😶' : kid.face;
      const munching = !on('lunch') && !lunchNow && (t * 7 + i * 3) % 5 === 0;
      if (t === arrive && arrive > BELL) tag = '😅 Late!';
      else if (lunchNow) tag = '🍱 Lunch!';
      else if (munching) tag = `${k.snack} Munch!`;
      else if (t === leave - 1 && leave < HOME) tag = '👋 Going home!';
      else if (i === SNEEZER && on('sneeze')) tag = '✋🤧 May I sneeze?';
      else if (on('hush')) tag = '…';
    } else if (t >= BELL && t < arrive) {
      tag = 'Not here yet';
    } else if (t >= leave && t < HOME) {
      tag = '🚶 Went home';
    }
    const odd = /Late|Munch|Going|Not here|Went/.test(tag) ? ' rules-trouble' : '';
    return `<div class="rules-desk${here ? '' : ' rules-empty'}${odd}">
      <span class="rules-kid" aria-hidden="true">${face}</span>
      <span class="rules-name">${kid.name}</span>
      <span class="rules-tag">${tag}</span>
    </div>`;
  }).join('');

  const ring = (t === BELL && on('bell')) || (t === LUNCH[0] && on('lunch')) || (t === HOME && on('stay'));
  $('bell').classList.toggle('rules-ring', ring);
}

function drawTeacher() {
  const c = chaos();
  const f = fun();
  let face = '😄';
  let say = 'What a lovely class!';
  if (f < 50) { face = '😐'; say = 'So many rules… no one smiles.'; }
  else if (c >= 75) { face = '😩'; say = 'Where is everyone? Who’s eating?'; }
  else if (c >= 50) { face = '😟'; say = 'It’s still a bit wild in here.'; }
  else if (c > 0) { face = '🙂'; say = 'Better! Nearly there.'; }
  $('teacher-face').textContent = face;
  $('teacher-say').textContent = say;
}

function drawMeters() {
  const c = chaos();
  const f = fun();
  $('chaos-out').textContent = `${c}%`;
  $('fun-out').textContent = `${f}%`;
  $('chaos-fill').style.width = `${c}%`;
  $('fun-fill').style.width = `${f}%`;
  const goods = GOOD.filter(on).length;
  let status = 'Some rules: it’s getting calmer…';
  if (goods === 0 && sillyCount() === 0) status = 'No rules at all: chaos!';
  else if (sillyCount() >= 2) status = 'Too many rules: calm, but no fun.';
  else if (c === 0 && sillyCount() === 0) status = 'Just right: a few fair rules, each with a reason.';
  $('status').textContent = status;
}

// ---------- The game corner ----------

function newGame() {
  game = { pos: { zoya: 0, ishaan: 0 }, turn: 'zoya', over: false, shout: '' };
}

function drawGame() {
  const order = [12, 11, 10, 9, 8, 7, 1, 2, 3, 4, 5, 6];
  $('track').innerHTML = order.map((n) => {
    const jump = JUMPS[n] ? (JUMPS[n] > n ? '🪜' : '🐍') : '';
    const tokens = Object.keys(PLAYERS).filter((p) => game.pos[p] === n)
      .map((p) => `<i class="rules-token rules-t-${p}"></i>`).join('');
    return `<span class="rules-sq${n === 12 ? ' rules-goal' : ''}"><small>${n}</small>${jump}${tokens}</span>`;
  }).join('');
  const turns = on('turns');
  const closed = on('nogames');
  $('closed').hidden = !closed;
  for (const p of Object.keys(PLAYERS)) {
    const el = document.querySelector(`[data-spot="${p}"]`);
    el.classList.toggle('rules-turn', turns && !closed && game.turn === p && !game.over);
  }
  let shout = game.shout;
  if (!shout) {
    if (closed) shout = 'Nothing to do…';
    else if (!turns) shout = '“Mine!” “No, mine!” Nobody gets to play.';
    else if (!game.over) shout = `${PLAYERS[game.turn]}’s turn.`;
  }
  $('shout').textContent = shout;
  $('face-zoya').textContent = closed ? '😞' : turns ? '🙂' : '😠';
  $('face-ishaan').textContent = closed ? '😞' : turns ? '🙂' : '😠';
}

function roll(player) {
  const n = 1 + Math.floor(Math.random() * 6);
  let to = Math.min(12, game.pos[player] + n);
  let note = `${PLAYERS[player]} rolls ${n}.`;
  if (JUMPS[to]) {
    note += JUMPS[to] > to ? ' Up a ladder!' : ' Down a snake!';
    to = JUMPS[to];
  }
  game.pos[player] = to;
  game.turn = player === 'zoya' ? 'ishaan' : 'zoya';
  if (to === 12) {
    game.over = true;
    note = `${PLAYERS[player]} wins! “Good game!” “Good game!”`;
    if (complete('game')) cello.say('A whole game, and no fighting! Taking turns makes it fair.', { mood: 'wow', ms: 5000 });
    const g = game;
    setTimeout(() => {
      if (g !== game) return;
      newGame();
      draw();
    }, 3000);
  }
  game.shout = note;
  drawGame();
  game.shout = '';
}

// ---------- The fair-rule maker ----------

function newMaker() {
  maker = { what: 'bags', who: null, why: null };
  drawMaker();
}

function mineText() {
  const what = WHAT[maker.what];
  const who = maker.who ? WHO[maker.who] : '___';
  const why = maker.why === 'reason' ? what.why : maker.why === 'none' ? 'just because' : '___';
  return `${who} must ${what.text}, ${why}.`;
}

function drawMaker() {
  document.querySelectorAll('[data-what]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.what === maker.what)));
  document.querySelectorAll('[data-who]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === maker.who)));
  document.querySelectorAll('[data-why]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.why === maker.why)));
  const why = WHAT[maker.what].why;
  $('why-reason').textContent = why[0].toUpperCase() + why.slice(1);
  mineEl.textContent = `✏️ ${mineText()}`;
  const pinned = boardEl.contains(mineEl);
  document.querySelectorAll('.rules-chip').forEach((b) => { b.disabled = pinned; });
}

function chip(kind, value) {
  if (boardEl.contains(mineEl)) return;
  maker[kind] = value;
  drawMaker();
}
document.querySelectorAll('[data-what]').forEach((b) => b.addEventListener('click', () => chip('what', b.dataset.what)));
document.querySelectorAll('[data-who]').forEach((b) => b.addEventListener('click', () => chip('who', b.dataset.who)));
document.querySelectorAll('[data-why]').forEach((b) => b.addEventListener('click', () => chip('why', b.dataset.why)));

// ---------- Dragging ----------

function whyNot(piece, spot) {
  const where = spot.dataset.spot;
  if (piece.dataset.piece === 'dice') {
    if (where !== 'zoya' && where !== 'ishaan') return 'The dice goes to a player. Drop it on Zoya or Ishaan.';
    if (on('nogames')) return 'The “No games, ever” rule is up, so no one may play. Take that one down?';
    if (on('turns') && game.over) return 'That game is over. A new one starts in a moment!';
    if (on('turns') && where !== game.turn) return `It’s ${PLAYERS[game.turn]}’s turn. Taking turns is the rule, so it’s fair.`;
    return null;
  }
  if (where === 'zoya' || where === 'ishaan') return 'Rules go on the rule board, up where everyone can see them.';
  if (piece === mineEl && where === 'board') {
    if (!maker.who || !maker.why) return 'Pick who the rule is for, and why, first.';
    if (maker.who !== 'all') return `Why only ${maker.who === 'blue' ? 'kids with blue bags' : 'names with S'}? A fair rule is for everyone.`;
    if (maker.why === 'none') return '“Just because” isn’t a reason. A good rule says why.';
  }
  if (piece === mineEl && where === 'maker') return null;
  if (piece !== mineEl && where === 'maker') return 'That slot is for the rule you make yourself.';
  return null;
}

const drag = createDrag({
  root: sceneEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => !whyNot(piece, spot),
  onRefuse: (piece, spot) => cello.say(whyNot(piece, spot), { mood: 'wow', ms: 4500 }),
  onDrop: (piece, spot) => {
    const where = spot.dataset.spot;
    if (piece.dataset.piece === 'dice') {
      if (!on('turns')) {
        game.shout = '“Mine!” “No, MINE!” They both grab it. No one plays.';
        drawGame();
        game.shout = '';
        cello.say('They both grabbed it! With no rule, the dice goes to whoever grabs first.', { mood: 'wow', ms: 4500 });
        return;
      }
      roll(where);
      return;
    }
    const key = piece.dataset.rule;
    const wasOn = boardEl.contains(piece);
    if (where === 'board') {
      if (wasOn) return;
      boardEl.append(piece);
      if (key === 'mine') {
        if (complete('fair')) cello.say('A fair rule: it’s for everyone, and it has a reason. Pinned!', { mood: 'wow', ms: 4500 });
        else cello.say('Pinned! A fair rule, with a reason.', { ms: 3000 });
      } else if (RULES[key].good) {
        if (complete('first')) cello.say(`${RULES[key].on} One problem fixed!`, { ms: 5000 });
        else cello.say(RULES[key].on, { ms: 4500 });
      } else {
        cello.say(RULES[key].on, { mood: 'wow', ms: 4500 });
      }
    } else if (key === 'mine') {
      $('maker-slot').append(piece);
    } else if (!RULES[key].good) {
      piece.remove(); // silly rules go back where they came from
      if (wasOn) {
        tookSilly = true;
        cello.say('Gone! The class can breathe again.', { ms: 3000 });
      }
    } else {
      boxEl.append(piece);
      if (wasOn) {
        cello.say(RULES[key].off, { mood: 'wow', ms: 5000 });
        complete('off');
      }
    }
    afterRules();
  },
});

function afterRules() {
  draw();
  if (chaos() === 0 && complete('calm')) {
    setTimeout(() => cello.say('No more chaos! Every problem has a rule to fix it.', { mood: 'wow', ms: 5000 }), 600);
  }
  if (sillyCount() === SILLY.length && complete('toomany')) {
    setTimeout(() => cello.say('Too many rules! The class is quiet, but no one is happy. More rules isn’t always better.', { mood: 'wow', ms: 7000 }), 600);
  }
  if (tookSilly && chaos() === 0 && sillyCount() === 0 && complete('justright')) {
    setTimeout(() => cello.say('Just right! A few fair rules, each with a reason. Order, and fun too.', { mood: 'wow', ms: 6000 }), 600);
  }
}

// ---------- The panel ----------

function draw() {
  drawClass();
  drawTeacher();
  drawMeters();
  drawGame();
  drawMaker();
}

$('pile').addEventListener('click', () => {
  const next = SILLY.find((k) => !on(k));
  if (!next) {
    cello.say('Every silly rule is up already! Try taking some down.', { ms: 4000 });
    return;
  }
  boardEl.append(ruleCard(next));
  cello.say(RULES[next].on, { mood: 'wow', ms: 4500 });
  afterRules();
});

$('clear-rules').addEventListener('click', () => {
  const had = [...boardEl.querySelectorAll('[data-rule]')].length > 0;
  if (sillyCount() > 0) tookSilly = true;
  fillBox();
  draw();
  cello.say(had
    ? 'Every rule is down. Here comes the chaos again!'
    : 'There are no rules up yet. That’s why it’s so wild!', { mood: 'wow', ms: 4500 });
});

bindToggle('pause', (p) => {
  paused = p;
  stageEl.classList.toggle('paused', p);
});

$('reset').addEventListener('click', () => {
  fillBox();
  tookSilly = false;
  newDay();
  newGame();
  newMaker();
  draw();
  cello.say('A new day, and no rules again. Here we go!', { important: false });
});

// The clock ticks every second; the day starts again after home time.
setInterval(() => {
  if (paused) return;
  day.t += 1;
  if (day.t > LAST) newDay();
  drawClass();
}, 1000);

fillBox();
newDay();
newGame();
newMaker();
draw();
