// Word cousins: languages as a family tree. She picks a meaning (mother,
// father, three, new) and lines up the word cards. Once two cousins sit side
// by side, the sounds they share in the same places light up, and each word
// grows onto its branch of the tree. The rule is the sound test: a word joins
// the family only if it matches word after word, not just once. The Tamil
// card (a different family, Dravidian) fails it and goes to its own family.
// Switch the sound test off, and judging by looks lets Tamil's "ammā" in for
// mother, but not "mūṉṟu" for three: looks aren't the test; family is.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindSlider, bindToggle } from './controls.js';

const PARTS = {
  root: { name: 'Oldest ancestor', text: 'A language spoken very, very long ago. No one wrote it down, but experts can rebuild some of its words by comparing its children.' },
  east: { name: 'Eastern branch', text: 'Sanskrit, the language of the Vedas, grew on this branch. Hindi, Bengali, Marathi, and many more languages of India grew on it later.' },
  south: { name: 'Two southern branches', text: 'Greek and Latin, two old languages of Europe. Each has a branch of its own. Spanish, French, and Italian grew out of Latin.' },
  north: { name: 'Northern branch', text: 'German and English. On this branch, the old p sound slowly turned into f. So where Latin has pater, English has father.' },
  lineup: { name: 'Line-up', text: 'Words that mean the same thing, side by side. When sounds match in the same places, word after word, the languages are cousins.' },
  other: { name: 'Other family', text: 'Tamil, Telugu, Kannada, and Malayalam belong to a different family, called Dravidian. It has its own cousins, and a long history of its own.' },
};

// The languages on the tree, left to right. when: old or today.
const LANGS = [
  { id: 'sa', name: 'Sanskrit', when: 'old', branch: 'east' },
  { id: 'hi', name: 'Hindi', when: 'today', branch: 'east' },
  { id: 'el', name: 'Greek', when: 'old', branch: 'greek' },
  { id: 'la', name: 'Latin', when: 'old', branch: 'latin' },
  { id: 'de', name: 'German', when: 'today', branch: 'north' },
  { id: 'en', name: 'English', when: 'today', branch: 'north' },
];

// The words, with the shared sounds in [brackets]. ta is the Tamil card.
// A [p] and an [f] are the same sound, before and after the change, so
// they light in different colors (see SHIFTED).
const WORDS = {
  mother: { sa: '[m]ā[t][ṛ]', hi: '[m]ā[t]ā', el: '[m]ē[t]ē[r]', la: '[m]a[t]e[r]', de: '[M]u[tt]e[r]', en: '[m]o[th]e[r]', ta: 'a[mm]ā', shared: 'm, then t, then r' },
  father: { sa: '[p]i[t][ṛ]', hi: '[p]i[t]ā', el: '[p]a[t]ē[r]', la: '[p]a[t]e[r]', de: '{V}a[t]e[r]', en: '{f}a[th]e[r]', ta: 'a[pp]ā', shared: 'p (or f), then t, then r' },
  three: { sa: '[t][r]ayas', hi: '[t]īn', el: '[t][r]eis', la: '[t][r]ēs', de: '[d][r]ei', en: '[th][r]ee', ta: 'mūṉṟu', shared: 't, then r' },
  new: { sa: '[n]ava', hi: '[n]ayā', el: '[n]eos', la: '[n]ovus', de: '[n]eu', en: '[n]ew', ta: 'putiya', shared: 'n at the start' },
};
// Does the Tamil word look like the others, to the eye alone?
const LOOKS_ALIKE = { mother: true, father: true, three: false, new: false };
const TAMIL_SAYS = { mother: 'ammā', father: 'appā', three: 'mūṉṟu', new: 'putiya' };

// Down the northern branch, for father: p slowly becomes f.
const WALK = [
  { word: '*{p}əter', note: 'Very long ago (rebuilt by experts)' },
  { word: '*{f}adēr', note: 'Old northern language (rebuilt)' },
  { word: '{f}æder', note: 'Old English, over 1,000 years ago' },
  { word: '{f}ather', note: 'English today (German: Vater)' },
];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const sceneEl = $('scene');

const lesson = createLesson({
  topic: 'wordcousins',
  parts: PARTS,
  stageEl,
  greeting: 'Words have families, just like people! Line up the words for mother, and see which sounds match.',
  allPartsLine: 'You know the whole family tree!',
  doneLine: 'Every star! You’re a real word detective. 🔤',
});
const { cello, complete } = lesson;

let meaning = 'mother';
let soundTest = true;
let paused = false;
let triedLooks = new Set(); // meanings where she tried Tamil with the sound test off

// '[m]ā[t]' → spans; [x] is a shared sound, {x} the same sound after it changed.
const marked = (text, lit = true) => text
  .replace(/\[([^\]]+)\]/g, (_, s) => (lit ? `<b class="wordcousins-lit">${s}</b>` : s))
  .replace(/\{([^}]+)\}/g, (_, s) => (lit ? `<b class="wordcousins-lit wordcousins-shift">${s}</b>` : s));
const plain = (text) => text.replace(/[[\]{}]/g, '');

// ---------- Drawing ----------

function cardHtml(lang, name) {
  return `<button class="wordcousins-card" data-piece="${lang}"><span class="wordcousins-word">${plain(WORDS[meaning][lang])}</span><span class="wordcousins-lang">${name}</span></button>`;
}

function newRound() {
  const cards = [...LANGS.map((l) => [l.id, l.name]), ['ta', 'Tamil']];
  // Shuffle, so the tray isn't in tree order.
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  $('tray').innerHTML = cards.map(([id, name]) => cardHtml(id, name)).join('');
  $('slots').innerHTML = Array.from({ length: 7 }, (_, i) => `<button class="wordcousins-slot" data-spot="${i}" aria-label="Line-up slot ${i + 1}"></button>`).join('');
  $('other-words').innerHTML = '';
  document.querySelectorAll('[data-meaning]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.meaning === meaning)));
  drawLeaves();
  drawLine();
}

// The family words now in the line-up.
const lined = () => [...$('slots').querySelectorAll('[data-lang]')].map((el) => el.dataset.lang);

function drawLeaves() {
  const inLine = lined();
  const lit = inLine.filter((l) => l !== 'ta').length >= 2;
  $('leaves').innerHTML = LANGS.map((l) => {
    const has = inLine.includes(l.id);
    return `<div class="wordcousins-leaf wordcousins-${l.branch}${has ? ' grown' : ''}">
      <span class="wordcousins-leaf-name">${l.name}</span>
      <span class="wordcousins-leaf-word">${has ? marked(WORDS[meaning][l.id], lit) : '?'}</span>
      <small>${l.when}</small>
    </div>`;
  }).join('');
}

function drawLine() {
  const inLine = lined();
  const family = inLine.filter((l) => l !== 'ta');
  const lit = family.length >= 2;
  $('slots').querySelectorAll('[data-lang]').forEach((el) => {
    const lang = el.dataset.lang;
    // The Tamil word lights only by looks, and in its own color.
    el.querySelector('.wordcousins-word').innerHTML = lang === 'ta'
      ? marked(WORDS[meaning].ta, lit).replace(/wordcousins-lit/g, 'wordcousins-lit wordcousins-look')
      : marked(WORDS[meaning][lang], lit);
  });
  $('line-note').textContent = lit ? `: shared sounds, ${WORDS[meaning].shared}` : '';
  drawLeaves();
}

function drawWalk(step) {
  const w = WALK[step];
  $('drift').innerHTML = `<span class="wordcousins-drift-label">Northern branch, father:</span>
    ${WALK.map((s, i) => `<span class="wordcousins-step${i === step ? ' now' : ''}">${marked(s.word)}</span>`).join('<span aria-hidden="true">→</span>')}
    <span class="wordcousins-drift-note">${w.note}</span>`;
}

// ---------- Lining up ----------

let refusal = '';
function canDrop(piece, spot) {
  const lang = piece.dataset.piece;
  if (spot.dataset.spot === 'other') {
    if (lang === 'ta') return true;
    const name = LANGS.find((l) => l.id === lang).name;
    refusal = `${name} isn’t in that family. Its cousins are in the line-up.`;
    return false;
  }
  if (spot.querySelector('[data-lang]')) {
    refusal = 'That slot is taken. Try an empty one.';
    return false;
  }
  if (lang !== 'ta') return true;
  // The Tamil card meets the test.
  if (soundTest) {
    complete('decoy');
    refusal = meaning === 'mother' || meaning === 'father'
      ? `${TAMIL_SAYS[meaning]} has an ${meaning === 'mother' ? 'm' : 'p'}, a bit like the others. But test more words: Tamil’s three is mūṉṟu, nothing like trayas or three. Tamil is from another family!`
      : `${TAMIL_SAYS[meaning]} doesn’t share the sounds (${WORDS[meaning].shared}). Tamil is from another family. Put it with its own cousins.`;
    return false;
  }
  triedLooks.add(meaning);
  if (LOOKS_ALIKE[meaning]) return true;
  refusal = `Even by looks, ${TAMIL_SAYS[meaning]} doesn’t fit. A look-alike can match once, but real cousins match word after word.`;
  if (triedLooks.has('mother') || triedLooks.has('father')) complete('looks');
  return false;
}

createDrag({
  root: sceneEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece, spot) => !paused && canDrop(piece, spot),
  onRefuse: () => {
    if (paused) cello.say('We’re paused. Press Pause again to play.', { ms: 2500 });
    else if (refusal) cello.say(refusal, { mood: 'wow', ms: 7000 });
  },
  onDrop: (piece, spot) => {
    const lang = piece.dataset.piece;
    // A placed word is no longer a button (a slot is one already).
    const word = document.createElement('span');
    word.className = 'wordcousins-card placed';
    word.dataset.lang = lang;
    word.innerHTML = piece.innerHTML;
    piece.remove();
    if (spot.dataset.spot === 'other') {
      $('other-words').append(word);
      cello.say(`Home! Tamil’s cousins say three as mūḍu (Telugu), mūru (Kannada), and mūnnu (Malayalam). Its own family!`, { ms: 6000 });
      return;
    }
    spot.append(word);
    drawLine();
    const family = lined().filter((l) => l !== 'ta');
    if (lang === 'ta') {
      cello.say(`By looks, ${TAMIL_SAYS[meaning]} fits in. Now switch to Three, and try the Tamil word again.`, { mood: 'wow', ms: 6000 });
      if (triedLooks.has('three') || triedLooks.has('new')) complete('looks');
      return;
    }
    if (complete('line')) cello.say('One word in! Add another, and see what lights up.', { ms: 4000 });
    else if (family.length === 2) cello.say(`Look! The same sounds in the same places: ${WORDS[meaning].shared}.`, { mood: 'wow', ms: 5000 });
    if (family.length === LANGS.length) finishMeaning();
  },
});

const DONE_LINES = {
  mother: 'All six share m, then t, then r! Sanskrit, Latin, and English are cousins.',
  father: 'p in Sanskrit, Greek, and Latin, but f in English and German! The sound changed on the northern branch.',
  three: 't and r in all of them! English says th, and German says d: small changes, same family.',
  new: 'Every one starts with n! Word after word, the cousins match.',
};

function finishMeaning() {
  complete(meaning === 'three' || meaning === 'new' ? 'more' : meaning);
  cello.say(DONE_LINES[meaning], { mood: 'wow', ms: 7000 });
}

// ---------- The panel ----------

document.querySelectorAll('[data-meaning]').forEach((b) => b.addEventListener('click', () => {
  meaning = b.dataset.meaning;
  newRound();
  cello.say(`Words for ${meaning}. Line them up!`, { important: false });
}));

bindSlider('walk', (v) => ['very long ago', 'old', 'over 1,000 years ago', 'today'][v], (v) => {
  drawWalk(v);
  if (v === WALK.length - 1 && complete('drift')) {
    cello.say('p became f, a little at a time, over many lifetimes. Sanskrit, Greek, and Latin kept the p!', { mood: 'wow', ms: 6000 });
  }
});

bindToggle('rule-sound', (on) => {
  soundTest = on;
  cello.say(on
    ? 'Sound test is back. Cousins must match word after word.'
    : 'No sound test now: just looks. Try the Tamil word for mother.', { ms: 4500 });
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

$('reset').addEventListener('click', () => {
  newRound();
  cello.say('Shuffled! Line them up again.', { important: false });
});

newRound();
