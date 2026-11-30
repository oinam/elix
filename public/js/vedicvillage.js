// A Vedic village: three small rules she plays with. A wattle and daub house
// goes up only in the right order; a swap at the market happens only when each
// side wants what the other has (no coins yet); and the rajan decides with the
// sabha and samiti, until she switches the assemblies off and he decides alone.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  rajan: { name: 'Rajan (chief)', text: 'The leader of the tribe. In the early days, the people chose him, and he listened to the assemblies.' },
  senani: { name: 'Senani (army chief)', text: 'He led the tribe’s fighters, in a battle or on a cattle raid, and helped the rajan keep the tribe safe.' },
  purohit: { name: 'Purohit (priest)', text: 'He led the prayers and the fire rituals (yajnas), and gave the rajan advice.' },
  assemblies: { name: 'Sabha and samiti', text: 'Two meetings of the tribe’s people, who talked things over and advised the rajan. Early on, some women spoke there too; later, women were shut out, which wasn’t fair.' },
  cattle: { name: 'Cattle (wealth)', text: 'Cows gave milk and ghee. With no coins, a family’s cattle were its wealth: the more cows, the richer the family.' },
  kula: { name: 'Family, clan, tribe', text: 'A family (kula) lived together, grandparents and all. Many families made a clan (vis), and many clans made a tribe (jana).' },
  varna: { name: 'Groups by work (varna)', text: 'Old texts describe four groups (varnas), by the work people did: priests, rulers and fighters, farmers and traders, and workers who served the others. Later, the group became fixed by birth, and that was unfair. Today, our Constitution’s Right to Equality says everyone is equal, whatever family they’re born into.' },
};

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');

const lesson = createLesson({
  topic: 'vedicvillage',
  parts: PARTS,
  stageEl,
  greeting: 'Welcome to a village from long ago! Let’s build a house first.',
  allPartsLine: 'You’ve met everyone in the village!',
  doneLine: 'Every star! You’d fit right in, about 3,000 years ago! 🛖',
});
const { cello, complete } = lesson;

let paused = false;
const wait = (ms) => new Promise((done) => {
  const tick = () => (paused ? setTimeout(tick, 200) : setTimeout(done, ms));
  tick();
});

// ---------- 1. The house ----------

const ORDER = ['posts', 'wattle', 'daub', 'thatch'];
const STEP_NAMES = { posts: 'posts', wattle: 'woven branches', daub: 'clay', thatch: 'roof' };
// Why a step can’t come yet: [what she tried][what’s missing]
const TOO_SOON = {
  wattle: 'Branches need something to weave around. Put up the posts first.',
  daub: { posts: 'Wet clay would just slide off the ground! Posts first, then branches for it to stick to.', wattle: 'Wet clay needs something to stick to. Weave the branches first.' },
  thatch: { posts: 'A roof can’t float in the air! It needs posts and walls under it.', wattle: 'The roof needs walls to sit on. Weave the branches first.', daub: 'Almost! Smear the clay on the walls first, or the rain will get in.' },
};
let step = 0;

function drawHouse() {
  document.querySelectorAll('.vedicvillage-layer').forEach((g) => {
    g.classList.toggle('on', ORDER.indexOf(g.dataset.layer) < step);
  });
  document.querySelectorAll('#house-tray [data-piece]').forEach((b) => {
    b.hidden = ORDER.indexOf(b.dataset.piece) < step;
  });
  $('house-step').textContent = step < ORDER.length ? `Step ${step + 1}: ${STEP_NAMES[ORDER[step]]}` : 'Done! 🏠';
}

createDrag({
  root: $('house-tray').closest('section'),
  pieces: '[data-piece]',
  spots: '[data-spot="plot"]',
  canDrop: (piece) => piece.dataset.piece === ORDER[step],
  onRefuse: (piece) => {
    const tried = piece.dataset.piece;
    const why = TOO_SOON[tried];
    cello.say(typeof why === 'string' ? why : why[ORDER[step]], { mood: 'wow', ms: 4500 });
    if (tried === 'thatch') complete('order');
  },
  onDrop: (piece) => {
    step += 1;
    drawHouse();
    if (step === 1) cello.say('Posts in the ground. That’s the frame!', { important: false });
    else if (step === 2) cello.say('Woven branches make the wall’s frame. That’s the wattle.', { ms: 4000 });
    else if (step === 3) cello.say('Smear on the wet clay. That’s the daub! It dries hard.', { ms: 4000 });
    else {
      cello.say('A wattle and daub house, with a thatch roof. Cozy!', { mood: 'wow', ms: 4500 });
      complete('house');
    }
  },
});

// ---------- 2. The market ----------

const ITEMS = {
  barley: { icon: '🌾', name: 'barley' },
  ghee: { icon: '🫙', name: 'ghee' },
  cow: { icon: '🐄', name: 'a cow' },
  pot: { icon: '🏺', name: 'a pot' },
  cloth: { icon: '🧵', name: 'cloth' },
  wheel: { icon: '🛞', name: 'a wheel' },
};
const TRADERS = {
  potter: { name: 'Gopa', has: 'pot', wants: 'barley' },
  weaver: { name: 'Ila', has: 'cloth', wants: 'pot' },
  carpenter: { name: 'Vasu', has: 'wheel', wants: 'cow' },
};
let bag;
let herd;
let swapped;

function drawMarket() {
  $('bag').innerHTML = bag.map((item, i) => `<button class="vedicvillage-piece vedicvillage-item" data-piece="${item}" data-i="${i}">
    <span aria-hidden="true">${ITEMS[item].icon}</span> ${ITEMS[item].name.replace(/^a /, '')}</button>`).join('');
  $('herd').innerHTML = `<span class="vedicvillage-herdlabel" data-part="cattle">🐮 Your herd</span>${
    Array.from({ length: herd }, () => '<button class="vedicvillage-piece vedicvillage-cow" data-piece="cow" aria-label="A cow">🐄</button>').join('')}`;
  document.querySelectorAll('.vedicvillage-trader').forEach((el) => {
    el.classList.toggle('done', swapped.has(el.dataset.spot));
  });
}

createDrag({
  root: $('bag').closest('section'),
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => {
    const t = TRADERS[spot.dataset.spot];
    return !swapped.has(spot.dataset.spot) && t.wants === piece.dataset.piece;
  },
  onRefuse: (piece, spot) => {
    const t = TRADERS[spot.dataset.spot];
    if (swapped.has(spot.dataset.spot)) {
      cello.say(`${t.name} has swapped already. Try someone else!`);
      return;
    }
    cello.say(`${t.name} doesn’t need ${ITEMS[piece.dataset.piece].name}. ${t.name} wants ${ITEMS[t.wants].name}. A swap works only if both want something.`, { mood: 'wow', ms: 5500 });
  },
  onDrop: (piece, spot) => {
    const key = spot.dataset.spot;
    const t = TRADERS[key];
    if (piece.dataset.piece === 'cow') herd -= 1;
    else bag.splice(Number(piece.dataset.i), 1);
    bag.push(t.has);
    swapped.add(key);
    drawMarket();
    const first = complete('trade');
    if (t.has === 'cloth') {
      complete('cloth');
      cello.say('Barley for a pot, then the pot for cloth. Two swaps, and no coins!', { mood: 'wow', ms: 5000 });
    } else if (t.has === 'wheel') {
      cello.say('One cow for a whole chariot wheel. Cattle were worth a lot!', { ms: 4500 });
    } else if (first) {
      cello.say(`A fair swap! You both got what you wanted.`, { ms: 3500 });
    } else {
      cello.say(`Now you have ${ITEMS[t.has].name}. Who wants that?`, { ms: 3500 });
    }
  },
});

// ---------- 3. The tribe’s council ----------

const rules = { assemblies: true };
const CANDIDATES = ['Kavi', 'Aruna', 'Sudhan'];
const QUESTIONS = [
  {
    ask: 'The old rajan has died. Who will lead the tribe now?',
    choices: [
      { label: '🧔 Kavi: wise and fair', pick: 'Kavi' },
      { label: '💪 Aruna: strong and brave', pick: 'Aruna' },
      { label: '👦 Sudhan: the old rajan’s son, still learning', pick: 'Sudhan' },
    ],
    together: (c) => `The sabha and samiti talked it over, and the people chose ${c.pick}. Welcome, Rajan ${c.pick}!`,
    alone: 'No one asked the people. The old rajan’s son, Sudhan, just took over, ready or not.',
    aloneRajan: 'Sudhan',
  },
  {
    ask: 'The tribe got back 20 cows from a raid. Who gets them?',
    choices: [
      { label: '🐄 Share them among the families' },
      { label: '👑 Give most to the rajan' },
    ],
    together: (c) => (c.label.includes('Share')
      ? 'The assemblies agreed. Each family gets some cows, and the rajan gets a gift too.'
      : 'The assemblies said no! The cows belong to everyone who helped. They shared them out.'),
    alone: 'The rajan decided alone. He kept 15 cows for himself, and no one could say a word.',
  },
  {
    ask: 'Another tribe’s herds are eating our grass. What now?',
    choices: [
      { label: '🤝 Talk first, and share the grass' },
      { label: '⚔️ Fight them' },
    ],
    together: (c) => (c.label.includes('Talk')
      ? 'The samiti agreed: talk first. The two tribes shared the grass, and no one got hurt.'
      : 'The sabha said: let’s talk first. They did, and there was no fight this time.'),
    alone: 'The rajan wanted more land, so he chose to fight. No assembly was there to say, “Wait, let’s talk.”',
  },
];
let qIndex = 0;
let deciding = false;
let rajan = 'Rajan';

function drawCouncil() {
  const q = QUESTIONS[qIndex];
  $('rajan-name').textContent = rajan === 'Rajan' ? 'Rajan' : `Rajan ${rajan}`;
  $('assemblies').classList.toggle('gone', !rules.assemblies);
  $('no-assemblies').hidden = rules.assemblies;
  $('question').textContent = q.ask;
  $('choices').innerHTML = rules.assemblies
    ? q.choices.map((c, i) => `<button class="btn press" data-choice="${i}">${c.label}</button>`).join('')
    : '<button class="btn press" data-choice="alone">👑 Let the rajan decide</button>';
  $('choices').querySelectorAll('button').forEach((b) => { b.disabled = deciding; });
}

$('choices').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-choice]');
  if (!btn || deciding) return;
  const q = QUESTIONS[qIndex];
  deciding = true;
  drawCouncil();
  $('outcome').textContent = rules.assemblies ? 'The sabha and samiti are talking it over…' : 'The rajan is thinking…';
  const asked = qIndex;
  await wait(900);
  if (asked !== qIndex || !deciding) return; // reset meanwhile
  deciding = false;
  if (btn.dataset.choice === 'alone') {
    $('outcome').textContent = q.alone;
    if (q.aloneRajan) rajan = q.aloneRajan;
    if (complete('alone')) cello.say('Without the assemblies, no one could stop the rajan. Later on, rajans grew powerful, and the assemblies faded away like this.', { mood: 'wow', ms: 8000 });
  } else {
    const c = q.choices[Number(btn.dataset.choice)];
    $('outcome').textContent = q.together(c);
    if (c.pick) {
      rajan = c.pick;
      if (complete('choose')) cello.say('In the early days, the people chose their rajan, just like that.', { ms: 5000 });
    }
  }
  drawCouncil();
});

function nextQuestion() {
  qIndex = (qIndex + 1) % QUESTIONS.length;
  deciding = false;
  $('outcome').textContent = '';
  drawCouncil();
}
$('next-question').addEventListener('click', nextQuestion);

bindToggle('rule-assemblies', (on) => {
  rules.assemblies = on;
  cello.say(on
    ? 'The sabha and samiti are back. Now the rajan has to listen.'
    : 'The assemblies are gone. Now the rajan decides everything alone. Ask him a question!', { mood: on ? 'happy' : 'wow', ms: 4500 });
  deciding = false;
  $('outcome').textContent = '';
  drawCouncil();
});

// ---------- The rest of the panel ----------

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

function newVillage() {
  step = 0;
  bag = ['barley', 'barley', 'ghee'];
  herd = 3;
  swapped = new Set();
  qIndex = 0;
  deciding = false;
  rajan = 'Rajan';
  $('outcome').textContent = '';
  drawHouse();
  drawMarket();
  drawCouncil();
}

$('reset').addEventListener('click', () => {
  newVillage();
  cello.say('A fresh start: an empty plot, a full bag, and a new question.', { important: false });
});

newVillage();
