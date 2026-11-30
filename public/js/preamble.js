// Build the Preamble: five word tiles go into the Preamble, and each one,
// placed, changes a toy country beside it. The country only follows its
// rulebook, so a word dropped on the country itself bounces back. Taking a
// word out undoes its change. Any word dropped on the Preamble snaps into its
// real place, so the sentence always reads in the right order.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindToggle } from './controls.js';

const PARTS = {
  people: { name: 'Opening words', text: '“We, the People of India.” The Constitution starts with the people, not a king or a ruler. The people give this rulebook to themselves.' },
  justice: { name: 'Promise of justice', text: 'Fair treatment for everyone: in how we live together, in work and money, and in having a say in the government.' },
  liberty: { name: 'Promise of liberty', text: 'Freedom to think, to say what you think, to believe, and to pray in your own way.' },
  equality: { name: 'Promise of equality', text: 'Everyone stands equal, and everyone gets the same chances, whatever family they’re born into.' },
  fraternity: { name: 'Promise of fraternity', text: 'Being like brothers and sisters: every person is treated with respect, and the country stays together as one.' },
  assembly: { name: 'Constituent Assembly', text: 'The group that wrote the Constitution. They adopted it on 26 November 1949, and it came into force on 26 January 1950, our Republic Day.' },
};

const WORDS = {
  sovereign: {
    on: 'Sovereign! No ruler from far away. The country makes its own choices, and up goes its own flag.',
    off: 'Without sovereign, the orders come from far away again, and the flag comes down.',
    yes: 'Our own flag. No ruler from outside: we decide for ourselves.',
    no: '📜 Orders from a ruler far away…',
  },
  socialist: {
    on: 'Socialist! Fair chances for every family: a school and light for every home, not just the big one.',
    off: 'Without socialist, only the big house gets a school and light nearby.',
    yes: 'Fair chances: a school and light for every home.',
    no: 'Only the big house gets a school and light.',
  },
  secular: {
    on: 'Secular! Every place of worship is welcome, and the government takes no religion’s side.',
    off: 'Without secular, no one promises that the government stays on no religion’s side.',
    yes: 'All welcome, all respected. The government is on no religion’s side.',
    no: 'Does the government take a side? Not promised yet.',
  },
  democratic: {
    on: 'Democratic! The people choose their government. Look, they’re lining up to vote.',
    off: 'Without democratic, no one asks the people. The voting line goes home.',
    yes: 'The people choose their government, by voting.',
    no: '🔒 No one asks the people.',
  },
  republic: {
    on: 'Republic! No crown. The head of the country is elected, not born to the job.',
    off: 'Without republic, a crown is back, passed down in one family.',
    yes: 'The President: elected, not born to the job.',
    no: 'A crown, passed down in one family.',
  },
};
const ORDER = Object.keys(WORDS);
const STARS = { sovereign: 'flag', republic: 'crown', democratic: 'vote', secular: 'welcome' };
const HOMES = ['🏡', '🛖', '🛖', '🛖'];
const QUEUE = ['👩', '👴', '🧔', '👧', '👳', '👵'];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const sceneEl = $('scene');
const trayEl = $('tray');
const frameEl = $('frame');

const lesson = createLesson({
  topic: 'preamble',
  parts: PARTS,
  stageEl,
  greeting: 'Here are five big words. Put each one in the Preamble, and watch the country change!',
  allPartsLine: 'You found every part of the Preamble! The people, the promises, and the date.',
  doneLine: 'Every star! You built the Preamble, and you know what it means. 📜',
});
const { cello, complete } = lesson;

let paused = false;
let votes = 0;

const placed = (word) => frameEl.contains(tile(word));
const tile = (word) => document.querySelector(`[data-word="${word}"]`);
const slot = (word) => frameEl.querySelector(`[data-slot="${word}"]`);
const narrow = () => matchMedia('(max-width: 820px)').matches;

// ---------- The toy country ----------

function draw() {
  const on = Object.fromEntries(ORDER.map((w) => [w, placed(w)]));
  for (const w of ORDER) {
    $(`note-${w}`).textContent = on[w] ? WORDS[w].yes : WORDS[w].no;
    $(`row-${w}`).classList.toggle('preamble-on', on[w]);
  }
  $('flag').hidden = !on.sovereign;
  $('head-hat').textContent = on.republic ? '' : '👑';
  $('head-face').textContent = on.republic ? '🧑‍💼' : '🤴';
  $('voters').textContent = on.democratic ? QUEUE.slice(0, 4 + (votes % 3)).join('') : '';
  $('homes').innerHTML = HOMES.map((h, i) => {
    const lit = on.socialist || i === 0;
    return `<span class="preamble-home${lit ? ' preamble-lit' : ''}"><span>${lit ? '💡📚' : '·'}</span>${h}</span>`;
  }).join('');
  $('faiths').classList.toggle('preamble-equal', on.secular);
}

// ---------- Dragging ----------

const drag = createDrag({
  root: sceneEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => spot.dataset.spot !== 'country',
  onRefuse: (piece) => cello.say(placed(piece.dataset.word)
    ? 'That word is in the Preamble already, so the country is following it.'
    : 'The country follows its rulebook. Put the word into the Preamble first, and watch!', { mood: 'wow', ms: 4500 }),
  onDrop: (piece, spot) => {
    const w = piece.dataset.word;
    const was = placed(w);
    if (spot.dataset.spot === 'frame') {
      if (was) return;
      slot(w).append(piece); // its real place, whichever slot it was dropped near
      draw();
      show(w);
      const star = STARS[w];
      const first = star ? complete(star) : false;
      cello.say(WORDS[w].on, { mood: first ? 'wow' : 'happy', ms: 5500 });
      if (ORDER.every(placed) && complete('whole')) {
        setTimeout(() => cello.say('All five words! A sovereign, socialist, secular, democratic republic. That’s India!', { mood: 'wow', ms: 6000 }), 2500);
      }
    } else {
      if (!was) return;
      trayEl.append(piece);
      sortTray();
      draw();
      show(w);
      cello.say(WORDS[w].off, { mood: 'wow', ms: 5500 });
      complete('off');
    }
  },
});

function sortTray() {
  ORDER.filter((w) => !placed(w)).forEach((w) => trayEl.append(tile(w)));
}

// On a phone, the country is below the Preamble: show her what changed.
function show(word) {
  const row = $(`row-${word}`);
  row.classList.remove('preamble-flash');
  void row.offsetWidth;
  row.classList.add('preamble-flash');
  if (narrow()) row.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- The panel ----------

bindToggle('pause', (p) => {
  paused = p;
  stageEl.classList.toggle('paused', p);
});

$('reset').addEventListener('click', () => {
  drag.cancel();
  ORDER.forEach((w) => trayEl.append(tile(w)));
  votes = 0;
  draw();
  cello.say('Back to five loose words. Build it again!', { important: false });
});

// The voting line shuffles along, one voter at a time.
setInterval(() => {
  if (paused || !placed('democratic')) return;
  votes += 1;
  draw();
}, 1500);

draw();
