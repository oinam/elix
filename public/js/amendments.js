// The rulebook grows: the Constitution is a book that can get new pages. She
// brings an idea to Parliament, sets how many members agree in each house, and
// votes. A page goes in only if two out of three agree in both houses. Switch
// that rule off, and one loud man fills the book with whims.
import { createLesson } from './lesson.js';
import { createDrag } from './drag.js';
import { bindSlider, bindToggle } from './controls.js';

const PARTS = {
  book: { name: 'The Constitution', text: 'India’s rulebook, since 26 January 1950. It can change, but only in careful steps.' },
  page: { name: 'Amendment', text: 'A change to the Constitution: a new page, or a page rewritten. India’s has been changed more than 100 times.' },
  lok: { name: 'Lok Sabha', text: 'The House of the People. Voters choose its members in elections. Here it has 30 seats; the real one has 543 elected seats.' },
  rajya: { name: 'Rajya Sabha', text: 'The Council of States. Most of its members are chosen by the states’ lawmakers. A change has to pass here too.' },
  line: { name: 'Two out of three', text: 'A change needs at least two out of every three members who vote, and more than half of the whole house, in both houses. An ordinary law needs just more than half.' },
  president: { name: 'The President', text: 'When both houses agree to a change, the President signs it. Then it’s part of the Constitution.' },
};

const SEATS = 30;
const NEED = 20; // two out of three of 30

// The ideas, and the pages they become.
const IDEAS = {
  1976: { name: 'Add duties', page: '<b>1976</b> · 42nd change: ten Fundamental Duties for every citizen, and “socialist” and “secular” join the Preamble.' },
  1978: { name: 'Property off the list', page: '<b>1978</b> · 44th change: property is no longer a Fundamental Right. It’s still protected by law.' },
  1988: { name: 'Vote at 18', page: '<b>1988</b> · 61st change: everyone 18 and older can vote, not just 21 and older (used from 1989).' },
  2002: { name: 'Free school', page: '<b>2002</b> · 86th change: free school is the right of every child aged 6 to 14, and parents get an eleventh duty.' },
  silly: { name: 'Everyone must clap for me!', page: '🎩 Everyone must clap for me!' },
};
const REAL = ['1976', '1978', '1988', '2002'];
const WHIMS = [
  '🎩 No one may laugh on Mondays!',
  '🎩 My hat is the only hat allowed!',
  '🎩 Bedtime is at 4 in the afternoon!',
  '🎩 All the mangoes belong to me!',
];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const voteBtn = $('vote');
const sliders = { lok: $('lok'), rajya: $('rajya') };

const lesson = createLesson({
  topic: 'amendments',
  parts: PARTS,
  stageEl,
  greeting: 'This is India’s rulebook. Drag an idea to Parliament, and see if enough members agree!',
  allPartsLine: 'You found all 6 parts! You know how the rulebook changes.',
  doneLine: 'Every star! You know why changing the rulebook is careful work! 📖',
});
const { cello, complete } = lesson;

let paused = false;
let rule = true;
let book; // { pages: [{ id, html, fair }], table: id | null, whims, timer }
const seats = { lok: 15, rajya: 15 };

function newBook() {
  clearTimeout(book?.timer);
  book = { pages: [], table: null, whims: 0, timer: null, busy: false };
  setSeats(15, 15);
  draw();
}

const inBook = (id) => book.pages.some((p) => p.id === id);

// ---------- Drawing ----------

function drawHouse(house) {
  const n = seats[house];
  $(`seats-${house}`).innerHTML = Array.from({ length: SEATS }, (_, i) => `<i class="${i < n ? 'yes' : ''}"></i>`).join('');
  $(`fill-${house}`).style.width = `${(n / SEATS) * 100}%`;
  $(`house-${house}`).classList.toggle('enough', rule && n >= NEED);
}

function draw() {
  const idea = book.table && IDEAS[book.table];
  const table = $('table');
  table.classList.toggle('full', Boolean(idea));
  table.innerHTML = idea
    ? `<span class="amendments-on">On the table</span> ${book.table === 'silly' ? '🎩' : `<b>${book.table}</b>`} ${idea.name}`
    : '📋 Drop an idea here to vote on it';
  document.querySelectorAll('[data-piece]').forEach((el) => {
    el.hidden = inBook(el.dataset.piece) || book.table === el.dataset.piece;
  });
  $('tray-empty').hidden = [...document.querySelectorAll('[data-piece]')].some((el) => !el.hidden);
  // Seats only matter while the rule is on, and the silly idea has only one fan.
  const locked = !idea || !rule || book.table === 'silly' || book.busy;
  Object.values(sliders).forEach((s) => { s.disabled = locked; });
  voteBtn.disabled = !idea || book.busy;
  $('loud').hidden = rule;
  document.querySelector('.amendments-hall').classList.toggle('amendments-norule', !rule);
  drawHouse('lok');
  drawHouse('rajya');

  const pages = [{ html: '<b>1950</b> · The Constitution begins: rights, a Parliament, and voting at 21.' }, ...book.pages];
  $('pages').innerHTML = pages.map((p) => `<li class="${p.silly ? 'amendments-whim' : ''}">${p.html}</li>`).join('');
  const added = book.pages.length;
  $('count').textContent = added ? `📄 ${added} new page${added === 1 ? '' : 's'}` : '📄 No new pages yet';
}

function setSeats(lok, rajya) {
  sliders.lok.value = lok;
  sliders.rajya.value = rajya;
  sliders.lok.dispatchEvent(new Event('input'));
  sliders.rajya.dispatchEvent(new Event('input'));
}

bindSlider('lok', (v) => `${v} of ${SEATS}`, (v) => { seats.lok = v; if (book) drawHouse('lok'); });
bindSlider('rajya', (v) => `${v} of ${SEATS}`, (v) => { seats.rajya = v; if (book) drawHouse('rajya'); });

// ---------- Bringing an idea to the table ----------

createDrag({
  root: stageEl,
  pieces: '[data-piece]',
  spots: '[data-spot]',
  canDrop: (piece) => !book.table && !book.busy && !(piece.dataset.piece === '2002' && !inBook('1976')),
  onRefuse: (piece) => {
    if (book.table || book.busy) {
      cello.say('Parliament is busy with one idea already. Vote on it first!', { ms: 4000 });
    } else {
      cello.say('The eleventh duty joins a list of duties, and that list isn’t in the book yet. Try 1976 first!', { mood: 'wow', ms: 5500 });
    }
  },
  onDrop: (piece) => {
    book.table = piece.dataset.piece;
    if (book.table === 'silly') {
      setSeats(1, 1);
      cello.say(rule
        ? 'Someone in a hat wants this. Only he agrees, and no one else wants to clap all day. Press Vote and see.'
        : 'No rule now. The loud man says it, so it goes in. Press Vote!', { mood: 'wow', ms: 6000 });
    } else {
      setSeats(15, 15);
      cello.say(rule
        ? 'Now slide how many members agree in each house. Two out of three is 20 of 30.'
        : 'With no rule, there’s no real vote. Press Vote and see.', { ms: 5000 });
    }
    draw();
  },
});

// ---------- The vote ----------

const wait = (ms) => new Promise((done) => {
  const tick = () => (paused ? setTimeout(tick, 200) : setTimeout(done, ms));
  tick();
});

voteBtn.addEventListener('click', async () => {
  const id = book.table;
  if (!id || book.busy) return;
  const thisBook = book;
  if (!rule) {
    // One loud voice is enough.
    book.busy = true;
    draw();
    await wait(600);
    if (thisBook !== book) return;
    addPage(id, false);
    if (id === 'silly') {
      complete('whim');
      cello.say('In it goes, just because one man said so! Uh-oh, he has more ideas…', { mood: 'wow', ms: 5500 });
      whimSoon();
    } else {
      cello.say('It went in, but only because one person said so. Next time, it could be anything.', { mood: 'wow', ms: 5500 });
    }
    return;
  }
  const lok = seats.lok >= NEED;
  const rajya = seats.rajya >= NEED;
  if (!lok || !rajya) {
    book.table = null;
    draw();
    if (id === 'silly') {
      complete('stopped');
      cello.say('Only 1 of 30 agreed. The silly idea stays out. That’s the rule doing its job!', { ms: 5500 });
    } else if (lok !== rajya) {
      complete('split');
      cello.say(`The ${lok ? 'Lok Sabha' : 'Rajya Sabha'} said yes, but the ${lok ? 'Rajya Sabha' : 'Lok Sabha'} didn’t. Both houses must agree, so the book stays the same.`, { mood: 'wow', ms: 7000 });
    } else {
      cello.say('Not enough members agreed, so the book stays the same. Try again!', { ms: 4500 });
    }
    return;
  }
  // Both houses agree; the President signs.
  book.busy = true;
  draw();
  $('president').classList.add('signing');
  cello.say('Both houses agree! Now the President signs…', { important: false });
  await wait(1400);
  $('president').classList.remove('signing');
  if (thisBook !== book) return;
  addPage(id, true);
  const first = complete('pass');
  if (id === '1988' && complete('vote18')) {
    cello.say('Now 18-year-olds can vote, too. That’s why the polling officer checks for 18!', { mood: 'wow', ms: 6000 });
  } else if (first) {
    cello.say('A new page in the Constitution! That’s an amendment.', { mood: 'wow', ms: 4500 });
  } else {
    cello.say('Signed, and in it goes!', { important: false });
  }
  if (REAL.every((r) => book.pages.some((p) => p.id === r && p.fair)) && complete('all')) {
    setTimeout(() => cello.say('All four real pages are in! The real book has more than 100 changes by now.', { mood: 'wow', ms: 6000 }), 2000);
  }
});

function addPage(id, fair) {
  book.pages.push({ id, html: IDEAS[id].page, fair, silly: id === 'silly' });
  book.table = null;
  book.busy = false;
  draw();
}

// With the rule off, the loud man keeps adding whims (and waits while paused).
function whimSoon() {
  const thisBook = book;
  clearTimeout(book.timer);
  const tick = () => {
    if (thisBook !== book || rule) return;
    if (paused) { book.timer = setTimeout(tick, 400); return; }
    if (book.whims >= WHIMS.length) return;
    book.pages.push({ id: `whim${book.whims}`, html: WHIMS[book.whims], fair: false, silly: true });
    book.whims += 1;
    draw();
    if (book.whims === 1) cello.say('He’s adding more pages, all by himself! Can you stop him?', { mood: 'wow', ms: 5000 });
    book.timer = setTimeout(tick, 3500);
  };
  book.timer = setTimeout(tick, 3500);
}

// ---------- The panel ----------

bindToggle('rule-two', (on) => {
  rule = on;
  if (on) {
    clearTimeout(book.timer);
    const unfair = book.pages.filter((p) => !p.fair).length;
    book.pages = book.pages.filter((p) => p.fair);
    if (book.table === 'silly') book.table = null;
    draw();
    cello.say(unfair
      ? 'The rule is back. Parliament votes the pages that went in without a fair vote back out. Phew!'
      : 'The rule is back: two out of three must agree.', { ms: 6000 });
  } else {
    draw();
    cello.say('No more two out of three. Now one loud voice can change the book. Try the clapping idea!', { mood: 'wow', ms: 6000 });
  }
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
});

$('reset').addEventListener('click', () => {
  newBook();
  cello.say('A fresh copy of the book, just as it was in 1950.', { important: false });
});

newBook();
