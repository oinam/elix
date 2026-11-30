// Election day: she runs a polling booth. The rules of a real Indian election
// are what the booth lets her do: only voters 18 or older get in, ink stops a
// second vote, and the Ballot button lets each voter vote once. Two rules can
// be switched off (ink, and the secret screen) to see why they're there.
import { createLesson } from './lesson.js';
import { bindToggle } from './controls.js';

const PARTS = {
  card: { name: 'Voter ID card', text: 'Every voter gets one from the Election Commission. It has their name, photo, and age, so the officer knows who they are.' },
  ink: { name: 'Ink mark', text: 'A purple line of ink on the left pointer finger. It won’t wash off for days, so everyone can see who has voted already.' },
  control: { name: 'Control unit', text: 'The officer’s box. Each press of Ballot lets the machine take exactly one vote, then it locks again.' },
  ballot: { name: 'Ballot unit', text: 'The voter’s side of the machine (EVM). It shows each candidate’s name and symbol, with a blue button to press.' },
  vvpat: { name: 'Paper slip (VVPAT)', text: 'A little window shows a printed slip with your choice for about seven seconds. Then it drops into a sealed box, to check the count later.' },
  screen: { name: 'Voting compartment', text: 'A screen around the machine, so no one can see how you vote. Your vote is a secret, and no one may ask you about it.' },
};

const CANDIDATES = {
  rocket: { symbol: '🚀', name: 'Rocket' },
  umbrella: { symbol: '☂️', name: 'Umbrella' },
  turtle: { symbol: '🐢', name: 'Turtle' },
};

// The line, in order. pick is who they'd choose in secret; brave voters stick
// to it even when someone's watching. One of the first few voters comes back
// later in a hat (see newElection), a different one each time.
const VOTERS = [
  { name: 'Asha', age: 34, face: '👩', pick: 'turtle', brave: true },
  { name: 'Dev', age: 19, face: '👦', pick: 'rocket' },
  { name: 'Riya', age: 10, face: '👧' },
  { name: 'Meena', age: 71, face: '👵', pick: 'umbrella' },
  { name: 'Farhan', age: 52, face: '👨', pick: 'turtle' },
  { name: 'Kabir', age: 18, face: '🧑', pick: 'rocket' },
  { name: 'Lakshmi', age: 45, face: '👩', pick: 'turtle' },
  { name: 'Tenzin', age: 17, face: '🧒' },
  { name: 'Joseph', age: 28, face: '🧔', pick: 'turtle' },
  { name: 'Gurpreet', age: 63, face: '👴', pick: 'turtle', brave: true },
  { name: 'Anu', age: 24, face: '👩', pick: 'rocket' },
];

const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const inkBtn = $('ink-btn');
const awayBtn = $('away-btn');
const ballotBtn = $('ballot-btn');
const countBtn = $('count');
const candButtons = [...document.querySelectorAll('[data-cand]')];

const lesson = createLesson({
  topic: 'elections',
  parts: PARTS,
  stageEl,
  greeting: 'You’re the polling officer today! Check each voter, then let them vote.',
  allPartsLine: 'You know every part of the booth! You could run a real one.',
  doneLine: 'Every star! You’d make a great Election Commissioner! 🗳️',
});
const { cello, complete } = lesson;

const rules = { ink: true, secret: true };
let paused = false;
let mock = null; // a Set of the buttons tested, while the mock poll is on
let election;

// Someone who voted early comes back in a hat, with a borrowed card.
function withRepeater() {
  const line = VOTERS.map((v) => ({ ...v }));
  const early = line.slice(0, 5).filter((v) => v.age >= 18);
  const who = early[Math.floor(Math.random() * early.length)];
  line.splice(6, 0, { ...who, name: 'Someone in a hat', hat: true, brave: false, repeat: who.name });
  return line;
}

function newElection() {
  election = {
    line: withRepeater(),
    voter: null, // at the desk
    inBooth: null, // waiting for Ballot, or voting
    inked: new Set(), // who has ink on their finger
    voted: new Set(), // the real people who have voted
    votes: { rocket: 0, umbrella: 0, turtle: 0 },
    ballots: 0,
    doubles: 0,
    doubler: '', // who voted twice
    pressured: 0,
    closed: false,
  };
  $('results').hidden = true;
  nextVoter();
}

// ---------- Drawing ----------

function drawQueue() {
  $('queue').innerHTML = election.line
    .map((v) => `<span class="queuer" title="${v.name}">${v.hat ? '🎩' : ''}${v.face}</span>`)
    .join('') || '<span class="queue-empty">The line is empty.</span>';
}

function drawVoter() {
  const v = election.voter;
  $('voter').classList.toggle('empty', !v);
  $('voter-face').textContent = v ? `${v.hat ? '🎩' : ''}${v.face}` : '🪑';
  $('voter-name').textContent = v ? v.name : 'No one';
  $('voter-age').textContent = v ? `Age ${v.age}` : 'Next, please!';
  $('finger').classList.toggle('inked', Boolean(v && election.inked.has(v.repeat ?? v.name)));
  const free = Boolean(v) && !election.inBooth && !mock;
  inkBtn.disabled = !free;
  awayBtn.disabled = !free;
  inkBtn.textContent = rules.ink ? '🖊️ Ink finger' : '✅ Let in';
}

function drawBooth() {
  const b = election.inBooth;
  $('booth').classList.toggle('busy', Boolean(b));
  $('booth-who').textContent = b ? `${b.hat ? '🎩' : ''}${b.face}` : '';
  ballotBtn.disabled = !b || b.voting || paused;
  ballotBtn.classList.toggle('waiting', Boolean(b) && !b.voting);
  $('screen').hidden = !rules.secret;
  $('loud').hidden = rules.secret;
  candButtons.forEach((btn) => { btn.disabled = !mock; });
  countBtn.disabled = !election.closed || !$('results').hidden;
}

function draw() {
  drawQueue();
  drawVoter();
  drawBooth();
}

// ---------- The line ----------

function nextVoter() {
  election.voter = election.line.shift() ?? null;
  if (!election.voter && !election.inBooth) {
    election.closed = true;
    cello.say('The line is empty, so voting is over. Now press Count the votes!', { ms: 5000 });
  }
  draw();
}

const tooYoung = (v) => v.age < 18;
const hasInk = (v) => election.inked.has(v.repeat ?? v.name);

inkBtn.addEventListener('click', () => {
  const v = election.voter;
  if (!v) return;
  if (tooYoung(v)) {
    cello.say(`Check the card: ${v.name} is only ${v.age}. You have to be 18 to vote.`, { mood: 'wow', ms: 4500 });
    return;
  }
  if (rules.ink && hasInk(v)) {
    cello.say('Look at that finger! There’s ink on it already, so they’ve voted.', { mood: 'wow', ms: 4500 });
    return;
  }
  if (rules.ink) election.inked.add(v.repeat ?? v.name);
  election.inBooth = v;
  drawVoter(); // show the fresh ink for a moment
  setTimeout(() => {
    election.voter = null;
    draw();
    cello.say('Now press Ballot, so the machine takes one vote.', { important: false });
  }, 700);
});

awayBtn.addEventListener('click', () => {
  const v = election.voter;
  if (!v) return;
  if (tooYoung(v)) {
    cello.say(v.age === 17
      ? `So close! ${v.name} can vote next year, at 18.`
      : `Right! ${v.name} is ${v.age}, too young to vote. Come back at 18!`, { ms: 4000 });
    complete('young');
  } else if (rules.ink && hasInk(v)) {
    cello.say(`Well spotted! That’s ${v.repeat} in a hat, with someone else’s card. The ink gave it away.`, { mood: 'wow', ms: 5000 });
    complete('inked');
  } else {
    cello.say(`${v.name} is old enough, and there’s no ink. Everyone 18 or older gets a vote!`, { ms: 4500 });
    return;
  }
  nextVoter();
});

// ---------- The machine ----------

const wait = (ms) => new Promise((done) => {
  const tick = () => (paused ? setTimeout(tick, 200) : setTimeout(done, ms));
  tick();
});

let slipTimer = null;
function showSlip(cand) {
  $('slip').textContent = cand ? `${CANDIDATES[cand].symbol} ${CANDIDATES[cand].name}` : '🔒 Only the voter sees it';
  $('vvpat').classList.add('show');
  clearTimeout(slipTimer);
  slipTimer = setTimeout(() => $('vvpat').classList.remove('show'), 2200);
}

function flash(cand) {
  const btn = candButtons.find((b) => b.dataset.cand === cand);
  btn.classList.add('lit');
  setTimeout(() => btn.classList.remove('lit'), 900);
}

ballotBtn.addEventListener('click', async () => {
  const v = election.inBooth;
  if (!v || v.voting) return;
  v.voting = true;
  drawBooth();
  const ballot = election; // a New election mid-vote drops this one
  await wait(1100);
  if (ballot !== election) return;
  // Watched, most people give in. Brave ones don't.
  const choice = rules.secret || v.brave ? v.pick : 'umbrella';
  if (choice !== v.pick) election.pressured += 1;
  if (election.voted.has(v.repeat ?? v.name)) {
    election.doubles += 1;
    election.doubler = v.repeat;
  }
  election.voted.add(v.repeat ?? v.name);
  election.votes[choice] += 1;
  election.ballots += 1;
  if (!rules.secret) flash(choice); // behind the screen, the light is the voter’s to see
  // Behind the screen, only the voter sees the slip.
  showSlip(rules.secret ? null : choice);
  if (complete('ballot')) cello.say('Beep! One vote in, and the machine locks again.', { ms: 3500 });
  else if (!rules.secret && choice !== v.pick) cello.say(`${v.name} looked at the loud man, and pressed Umbrella.`, { important: false });
  await wait(900);
  if (ballot !== election) return;
  election.inBooth = null;
  if (!election.voter) nextVoter();
  else draw();
});

// ---------- Mock poll ----------

bindToggle('mock', (on) => {
  if (on && (election.ballots > 0 || election.inBooth)) {
    $('mock').setAttribute('aria-pressed', 'false');
    cello.say('A mock poll happens before anyone votes. Press New election to try one.', { ms: 4500 });
    return;
  }
  mock = on ? new Set() : null;
  cello.say(on
    ? 'Test time! Press each button, and check the paper slip matches.'
    : 'Test votes cleared. Real voting can start!', { ms: 4000 });
  draw();
});

candButtons.forEach((btn) => btn.addEventListener('click', () => {
  if (!mock) return;
  const cand = btn.dataset.cand;
  mock.add(cand);
  flash(cand);
  showSlip(cand);
  if (mock.size === candButtons.length && complete('mock')) {
    cello.say('Every button prints the right slip. The machine works!', { mood: 'wow', ms: 4500 });
  }
}));

// ---------- Counting ----------

countBtn.addEventListener('click', () => {
  if (!election.closed) return;
  const { votes, ballots, voted } = election;
  const max = Math.max(...Object.values(votes));
  const winners = Object.keys(votes).filter((c) => votes[c] === max);
  const winner = winners.length === 1 ? winners[0] : null;
  const rows = Object.entries(CANDIDATES).map(([key, c]) => `
    <div class="bar-row${key === winner ? ' won' : ''}">
      <span class="bar-name">${c.symbol} ${c.name}</span>
      <span class="bar" style="--share: ${ballots ? votes[key] / ballots : 0}"></span>
      <b>${votes[key]}</b>
    </div>`).join('');
  const head = winner ? `${CANDIDATES[winner].symbol} ${CANDIDATES[winner].name} wins!` : 'It’s a tie!';
  $('results').innerHTML = `
    <h3>${head}</h3>
    ${rows}
    <p class="tally">${ballots} votes from ${voted.size} voters</p>
    <button class="btn press" id="results-close">OK</button>`;
  $('results').hidden = false;
  $('results-close').addEventListener('click', () => { $('results').hidden = true; drawBooth(); });
  drawBooth();
  complete('count');

  // Both rules can be off at once; each earns its star.
  const pushed = election.pressured > 0 && winner === 'umbrella';
  if (pushed) complete('nosecret');
  if (election.doubles > 0) {
    complete('noink');
    cello.say(`Uh-oh! ${ballots} votes, but only ${voted.size} voters. ${election.doubler} came back in a hat and voted twice. Ink stops that!`, { mood: 'wow', ms: 8000 });
  } else if (pushed) {
    cello.say('Umbrella won, but most people really wanted someone else. They were scared of the loud man. That’s why votes are secret!', { mood: 'wow', ms: 8000 });
  } else if (ballots === 0) {
    cello.say('No votes at all! An election needs voters.', { ms: 4000 });
  } else {
    cello.say('A fair count: one vote for each voter, all in secret.', { ms: 4500 });
  }
});

// ---------- The rest of the panel ----------

bindToggle('rule-ink', (on) => {
  rules.ink = on;
  cello.say(on
    ? 'Ink is back. Now everyone can see who has voted.'
    : 'No more ink. Keep an eye on the line… can you tell who has voted?', { ms: 4500 });
  draw();
});

bindToggle('rule-secret', (on) => {
  rules.secret = on;
  cello.say(on
    ? 'The screen is back. No one can see how you vote.'
    : 'The screen is gone, and a loud man is watching the machine. Uh-oh.', { mood: on ? 'happy' : 'wow', ms: 4500 });
  draw();
});

bindToggle('pause', (on) => {
  paused = on;
  stageEl.classList.toggle('paused', on);
  drawBooth();
});

$('reset').addEventListener('click', () => {
  if (mock) $('mock').click();
  newElection();
  cello.say('A new election! Here comes the line.', { important: false });
});

newElection();
