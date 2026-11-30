// The 2D twin of js/explorer.js, for pages drawn in HTML and SVG instead of
// Three.js (Social Science): Cello, the self-ticking "Try this!" stars,
// tap-to-learn parts, the info card, and Ask Cello.
//
// Parts are elements in the stage with data-part="<key>". The page lists its
// challenges in HTML as <li data-challenge="id">. A challenge called "parts"
// ticks itself when every part has been tapped.
import { createMascot, celebrate } from './mascot.js';
import { loadProgress, saveProgress, clearProgress } from './progress.js';
import { speak, stopSpeaking } from './voice.js';
import { addAsk } from './ask.js';

export function createLesson({
  topic,
  parts,
  stageEl,
  greeting,
  allPartsLine = `You found all ${Object.keys(parts).length} parts!`,
  doneLine = 'Every star! You really know how this works! 🏅',
}) {
  const partCount = Object.keys(parts).length;
  const challenges = [...document.querySelectorAll('[data-challenge]')].map((li) => li.dataset.challenge);
  let progress = loadProgress(topic);
  const cello = createMascot(document.getElementById('mascot'), { voice: true });

  // ---------- Tap to learn ----------

  const infoEl = document.getElementById('info');

  function showInfo(key) {
    document.getElementById('info-title').textContent = parts[key].name;
    document.getElementById('info-text').textContent = parts[key].text;
    infoEl.hidden = false;
    onPartFound(key);
    document.getElementById('info-found').textContent = `⭐ ${progress.parts.length} of ${partCount} parts found`;
    // Last, so the card is what Cello reads, not the “You found…” line.
    speak(`${parts[key].name}. ${parts[key].text}`);
  }

  // A part can also be a button that does something; the page calls learn()
  // itself for those, so a tap both acts and explains.
  stageEl.addEventListener('click', (e) => {
    const el = e.target.closest('[data-part]');
    if (!el || !parts[el.dataset.part]) return;
    // A button or a piece inside the part does its own job; only the part's
    // own surface (or a part that is itself a button) opens the card.
    const inner = e.target.closest('button, [data-piece]');
    if (inner && inner !== el && el.contains(inner)) return;
    showInfo(el.dataset.part);
  });

  document.getElementById('info-close').addEventListener('click', () => {
    infoEl.hidden = true;
    stopSpeaking();
  });

  // ---------- Stars ----------

  function renderProgress() {
    document.querySelectorAll('[data-challenge]').forEach((li) => {
      li.classList.toggle('done', progress.done.includes(li.dataset.challenge));
    });
    document.getElementById('try-count').textContent = `⭐ ${progress.done.length} of ${challenges.length}`;
    const partsCount = document.getElementById('parts-count');
    if (partsCount) partsCount.textContent = `(${progress.parts.length} of ${partCount})`;
  }

  // Returns true the first time a challenge is done.
  function complete(id) {
    if (progress.done.includes(id) || !challenges.includes(id)) return false;
    progress.done.push(id);
    progress.total = challenges.length;
    saveProgress(topic, progress);
    renderProgress();
    if (progress.done.length === challenges.length) {
      celebrate(stageEl, 90);
      setTimeout(() => cello.say(doneLine, { ms: 7000 }), 1200);
    } else {
      celebrate(stageEl, 24);
    }
    return true;
  }

  function onPartFound(key) {
    if (progress.parts.includes(key)) return;
    progress.parts.push(key);
    saveProgress(topic, progress);
    renderProgress();
    if (progress.parts.length === partCount && complete('parts')) {
      cello.say(allPartsLine, { mood: 'wow', ms: 5000 });
    } else {
      cello.say(`You found the ${parts[key].name.toLowerCase()}!`, { ms: 2500 });
    }
  }

  document.getElementById('reset-stars').addEventListener('click', () => {
    clearProgress(topic);
    progress = loadProgress(topic);
    renderProgress();
    cello.say('Fresh start! Let’s try it all again.');
  });

  renderProgress();
  addAsk({ cello, parts });
  stageEl.classList.add('ready'); // no 3D to wait for
  setTimeout(() => {
    // “Welcome back” is just shown, not said.
    const back = progress.done.length > 0;
    cello.say(back ? 'Welcome back! Can you get every star?' : greeting, { ms: 6000, aloud: !back });
  }, 600);

  return { complete, learn: showInfo, cello };
}
