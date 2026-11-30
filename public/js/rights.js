// Six rights: everyday scenes come along one by one, and she raises the shield
// (a Fundamental Right) that protects each. Only the right shield fits; a wrong
// one is refused with a kind hint. Then she does the duty that goes with it,
// and the rights-and-duties scale balances. "Switch a right off" shows the
// same scene without its protection.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  book: { name: 'The Constitution', text: 'India’s big rulebook. It came into force on 26 January 1950, and that’s why the day is Republic Day.' },
  court: { name: 'Courts', text: 'Judges decide what the law means. The Supreme Court is the highest court in India, and it guards your rights.' },
  education: { name: 'Right to Education', text: 'Since 2002, every child aged 6 to 14 has a right to free school. A law in 2009, the Right to Education Act, made it happen.' },
  rights: { name: 'Fundamental Rights', text: 'Six basic rights the Constitution promises every citizen. They help everyone live a fair and free life.' },
  property: { name: 'Right to property', text: 'It used to be a Fundamental Right, the seventh. In 1978 it came off the list. Your things are still protected by law.' },
  duties: { name: 'Fundamental Duties', text: 'Eleven things the Constitution asks every citizen to do, like caring for nature and public things. Ten came in 1976, and one more in 2002.' },
};

const SHIELDS = {
  equality: { icon: '⚖️', name: 'Equality' },
  freedom: { icon: '🕊️', name: 'Freedom' },
  exploitation: { icon: '✋', name: 'Against exploitation' },
  religion: { icon: '🙏', name: 'Freedom of religion' },
  culture: { icon: '📚', name: 'Culture and education' },
  remedies: { icon: '🏛️', name: 'Constitutional remedies' },
};

// One scene per right, in the book's order. Each pairs a right with a duty
// she can see in the same place.
const SCENES = [
  {
    right: 'equality',
    pic: '👧 👦 🧑‍⚖️',
    story: 'Meera and Rahul both broke a park bench while playing cricket. Now they stand before the judge.',
    safe: 'The judge gives them both the same small fine. Girl or boy, rich or poor, the law is the same for everyone.',
    without: 'The judge fines Meera, and lets Rahul go just because he’s a boy. That isn’t fair at all.',
    hint: 'This scene is about being treated the same. Look for the scales.',
    dutyBtn: '🔨 Mend the bench',
    duty: 'Meera and Rahul help mend the bench. Duty: take care of public property, because it belongs to all of us.',
    dutyPic: '👧 🔨 🪑 👦',
  },
  {
    right: 'freedom',
    pic: '🧑 🪁',
    story: 'Ravi loves kites. He wants to make kites for a living, and move to a city with a big kite festival.',
    safe: 'Off he goes! In India, you can choose your own work, say what you think, and live in any part of the country.',
    without: 'Someone tells Ravi which job he must do, and that he must stay where he is. No kites for Ravi.',
    hint: 'This one is about choosing your own work. Try the shield with the bird.',
    dutyBtn: '🧍 Stand for the anthem',
    duty: 'It’s Independence Day at the kite fair. The national anthem plays, and Ravi stands still with everyone. Duty: respect the flag and the anthem.',
    dutyPic: '🇮🇳 🧍 🪁',
  },
  {
    right: 'exploitation',
    pic: '🧒 🏭',
    story: 'A factory owner wants 12-year-old Sunil to work there all day, for hardly any pay.',
    safe: 'No! No child under 14 may work in a factory, a mine, or any dangerous job. Sunil goes to school instead.',
    without: 'Sunil works in the factory from morning to night. He’s tired, and he misses school. He’s only 12.',
    hint: 'This one is about a child made to work. Try the shield that stops unfair work.',
    dutyBtn: '🎒 Walk him to school',
    duty: 'Sunil’s mom walks him to school every morning. Duty: parents and guardians give children aged 6 to 14 the chance to learn.',
    dutyPic: '👩 🧒 🎒 🏫',
  },
  {
    right: 'religion',
    pic: '👵 🎊 🎶',
    story: 'Leela’s family is getting ready for their festival, with music, lamps, and sweets.',
    safe: 'They celebrate in their own way. Everyone may follow their own faith, and every faith is equal before the law.',
    without: 'Someone tells them they can’t celebrate their festival. The music goes quiet, and Leela feels sad.',
    hint: 'This one is about a festival and faith. Try the folded hands.',
    dutyBtn: '🍬 Share the sweets',
    duty: 'Leela’s family shares sweets with every neighbor, whatever their faith. Duty: live in harmony, like one big family.',
    dutyPic: '👵 🍬 🧑‍🤝‍🧑',
  },
  {
    right: 'culture',
    pic: '👩‍🏫 📖 🏫',
    story: 'In a village in Jharkhand, people speak Santali. They want their children to learn in Santali, too.',
    safe: 'They run a school in their own language, with its own script (Ol Chiki). Every group can keep its language and culture alive.',
    without: 'They’re told their language can’t be taught. Slowly, the children forget their grandparents’ songs.',
    hint: 'This one is about a language and a school. Try the shield with the books.',
    dutyBtn: '🥁 Learn the old songs',
    duty: 'The children learn their grandparents’ songs and dances, and share them with friends. Duty: value and protect our rich, shared heritage.',
    dutyPic: '🧒 🥁 💃 👴',
  },
  {
    right: 'remedies',
    pic: '🏭 💧 🐟',
    story: 'A factory pours dirty water into the river by Anjali’s village. The fish are dying, and people get sick.',
    safe: 'The village goes to court, and the court orders the factory to clean up. When a right is taken away, the courts can give it back.',
    without: 'No court will listen. The river stays dirty, and the village can’t make the factory stop.',
    hint: 'Someone’s right has been taken away. Which shield lets you go to court?',
    dutyBtn: '🌳 Plant trees by the river',
    duty: 'Now Anjali’s village keeps the river clean, and plants trees for the birds. Duty: protect nature, and be kind to animals.',
    dutyPic: '👧 🌳 🐟 🦆',
  },
];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const offBtn = $('rule-off');
const dutyBtn = $('duty-btn');

const lesson = createLesson({
  topic: 'rights',
  parts: PARTS,
  stageEl,
  greeting: 'Six shields guard your rights. Drag the right one onto each scene!',
  allPartsLine: 'You found all 6 parts! You know your rights and your duties.',
  doneLine: 'Every star! You know your rights, and your duties too! 🛡️',
});
const { cello, complete } = lesson;

let paused = false;
let state;

function newGame() {
  state = { at: 0, guarded: false, done: false, off: false, rights: 0, duties: 0, next: null };
  clearTimeout(state.next);
  offBtn.setAttribute('aria-pressed', 'false');
  draw();
}

const scene = () => SCENES[state.at];

// ---------- Drawing ----------

function draw() {
  const s = scene();
  const sh = SHIELDS[s.right];
  $('step').textContent = state.at < SCENES.length ? `Scene ${state.at + 1} of ${SCENES.length}` : 'All safe!';
  const card = $('card');
  card.classList.toggle('rights-off', state.off);
  card.classList.toggle('rights-safe', state.guarded && !state.off);
  $('pic').textContent = state.done && !state.off ? s.dutyPic : s.pic;
  $('story').textContent = state.off ? s.without : state.guarded ? s.safe : s.story;
  const slot = $('slot');
  slot.classList.toggle('filled', state.guarded && !state.off);
  slot.innerHTML = state.off
    ? '<span aria-hidden="true">🚫</span> No shield'
    : state.guarded
      ? `<span aria-hidden="true">${sh.icon}</span> ${sh.name}`
      : '<span aria-hidden="true">🛡️</span> Drop a shield here';
  dutyBtn.hidden = !state.guarded || state.off || state.done;
  dutyBtn.textContent = s.dutyBtn;
  $('duty-text').hidden = !state.done || state.off;
  $('duty-text').textContent = s.duty;
  drawScale();
}

function drawScale() {
  const tokens = (n, icon) => icon.repeat(n);
  $('tok-rights').textContent = tokens(state.rights, '🛡️');
  $('tok-duties').textContent = tokens(state.duties, '🤝');
  // The heavier pan sits lower.
  const lean = Math.max(-3, Math.min(3, state.rights - state.duties));
  $('pan-rights').style.setProperty('--drop', `${lean * 6}px`);
  $('pan-duties').style.setProperty('--drop', `${-lean * 6}px`);
  document.querySelector('.rights-scale').classList.toggle('balanced', state.rights > 0 && state.rights === state.duties);
}

// ---------- Shields ----------

createDrag({
  root: stageEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece) => !state.off && !state.guarded && !paused && piece.dataset.piece === scene().right,
  onRefuse: (piece) => {
    if (paused) {
      cello.say('We’re paused. Press Pause again to carry on.', { ms: 3000 });
    } else if (state.off) {
      cello.say('This right is switched off. Switch it back on first, and then the shield can go up.', { ms: 4500 });
    } else if (state.guarded) {
      cello.say('This scene is safe already. Now do your part!', { ms: 3500 });
    } else {
      const sh = SHIELDS[piece.dataset.piece];
      cello.say(`Not quite: that’s the ${sh.name} shield. ${scene().hint}`, { mood: 'wow', ms: 5500 });
      complete('wrong');
    }
  },
  onDrop: () => {
    state.guarded = true;
    state.rights += 1;
    draw();
    if (complete('shield')) cello.say('Shield up! That right keeps the scene fair. Now do your part.', { ms: 4500 });
    else cello.say('Shield up! Now, what can you do in return?', { important: false });
  },
});

dutyBtn.addEventListener('click', () => {
  if (!state.guarded || state.done || state.off) return;
  state.done = true;
  state.duties += 1;
  draw();
  if (complete('duty')) cello.say('You’ve got rights, and you’ve got duties. See how the scale balances?', { mood: 'wow', ms: 5500 });
  if (state.at === SCENES.length - 1) {
    complete('all');
    setTimeout(() => cello.say('All six scenes are safe, and the scale is balanced. Rights and duties go together!', { mood: 'wow', ms: 7000 }), 1500);
    return;
  }
  nextSceneSoon();
});

// The next scene arrives by itself after a moment (it waits while paused).
function nextSceneSoon() {
  const game = state;
  const tick = () => {
    if (game !== state) return;
    if (paused || state.off) { state.next = setTimeout(tick, 400); return; }
    state.at += 1;
    state.guarded = false;
    state.done = false;
    draw();
    cello.say('Here comes a new scene. Which shield protects it?', { important: false });
  };
  state.next = setTimeout(tick, 4500);
}

// ---------- The panel ----------

bindToggle('rule-off', (on) => {
  state.off = on;
  draw();
  const s = scene();
  if (!on) {
    cello.say(state.guarded ? 'The right is back, and so is the shield. Phew!' : 'The right is back on. Now raise its shield!', { ms: 4000 });
    return;
  }
  complete('off');
  if (s.right === 'remedies') {
    complete('heart');
    cello.say('Without a court to go to, no one can make sure the other rights are kept. Dr. Ambedkar called this right the heart and soul of the Constitution.', { mood: 'wow', ms: 9000 });
  } else {
    cello.say(`Without the ${SHIELDS[s.right].name} shield, the scene isn’t fair anymore. That’s why the right is there.`, { mood: 'wow', ms: 6000 });
  }
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

$('reset').addEventListener('click', () => {
  clearTimeout(state.next);
  newGame();
  cello.say('Back to the first scene. Shields ready!', { important: false });
});

newGame();
