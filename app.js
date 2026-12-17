import { choose, chips, nextRound, startSession } from './session.js';
import { feedback, fan, money, moves, renderTable, title } from './table.js';
import { cellAdvice, guidePage, historyPage, strategyPage } from './pages.js';
import { icon, stack } from './visuals.js';

const $ = selector => document.querySelector(selector);
const modal = $('#modal');
const key = 'pocket21:v1';
let session;
let current = 'table';
let showHint = false;
let mistakes = false;
let retry = null;
let audio;

function storageWarning() {
  $('#warning').hidden = false;
  $('#warning').textContent = 'Browser storage is unavailable. Progress may be lost when you close this tab.';
}

try {
  session = JSON.parse(localStorage.getItem(key)) || startSession();
} catch {
  session = startSession();
  storageWarning();
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(session));
  } catch {
    storageWarning();
  }
}

function sound() {
  if (!session.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  tone.frequency.setValueAtTime(640, now);
  tone.frequency.exponentialRampToValueAtTime(230, now + .07);
  gain.gain.setValueAtTime(.07, now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .09);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + .1);
}

function renderSound() {
  $('#sound').innerHTML = icon(session.sound ? 'sound' : 'muted');
  $('#sound').setAttribute('aria-pressed', String(session.sound));
  $('#sound').title = session.sound ? 'Mute sounds' : 'Enable sounds';
}

function render(animate = false) {
  const table = current === 'table';
  $('#table').hidden = !table;
  $('#page').hidden = table;
  renderSound();
  for (const button of document.querySelectorAll('nav button')) {
    if (button.dataset.page === current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (table) renderTable(session, showHint, animate);
  else if (current === 'guide') $('#page').innerHTML = guidePage();
  else if (current === 'history') $('#page').innerHTML = historyPage(session, mistakes);
  else $('#page').innerHTML = strategyPage(session.rules);
}

function dialog(name, body) {
  modal.innerHTML = `<div class="dialog-top"><h2 id="modal-title">${name}</h2>
    <button class="icon" aria-label="Close" data-command="close">${icon('close')}</button></div>${body}`;
  if (!modal.open) modal.showModal();
}

function settings() {
  dialog('Table settings', `<form id="options">
    <p>Six decks · Blackjack pays 3 to 2 · U.S. dealer peek</p>
    <label>Soft 17<select name="soft">
      <option value="s17">Dealer stands (S17)</option>
      <option value="h17" ${session.rules.h17 ? 'selected' : ''}>Dealer hits (H17)</option>
    </select></label>
    <label>Late surrender<input name="surrender" type="checkbox" ${session.rules.surrender ? 'checked' : ''}></label>
    <p>You can double after splitting and play up to four hands. Split aces get one card each.</p>
    <p>Changes apply to the chart now and to play on the next deal.</p>
    <button class="primary" type="submit">Save rules</button>
    <button type="button" data-command="reset" class="text-btn">Reset practice</button></form>`);
}

function changeBet() {
  const { balance, phase } = session.game;
  const playing = phase === 'play';
  dialog('Next bet', `<p>${playing ? 'The current bet stays in play. Your next bet will drop to $1 if you have too few chips.' : 'Choose a practice chip for the next hand.'}</p>
    <div class="chips">${chips.map(amount =>
      `<button aria-label="${money(amount)}" data-bet="${amount}" ${!playing && amount > balance ? 'disabled' : ''}
        aria-pressed="${session.bet === amount}">${stack(amount)}${money(amount)}</button>`).join('')}
    </div><p>Bankroll includes chips in play. You have ${money(balance)} available.</p>`);
}

function tryAgain(id) {
  const [n, i] = id.split(':').map(Number);
  retry = session.history.find(r => r.number === n).decisions[i];
  dialog('Try again', `<p>Practice this decision without risking any chips.</p>
    <div class="replay"><div>${fan(retry.cards)}You</div><div>${fan([retry.up])}Dealer</div></div>
    <div class="answers">${moves(retry.allowed, retry.allowed.includes('surrender'))}</div>`);
}

function handleCommand(command) {
  switch (command) {
    case 'hint':
      showHint = !showHint;
      session.hinted = true;
      break;
    case 'next':
    case 'refill':
      if (session.game.balance < 1) {
        session.game.balance = 100;
        session.bet = 5;
      }
      session = nextRound(session);
      showHint = false;
      break;
    case 'settings': return settings();
    case 'bet': return changeBet();
    case 'close': return modal.close();
    case 'reset':
      return dialog('Reset practice?', `<p>This clears your hand history, stats and current hand on this device. You’ll start again with $100.</p>
        <button class="primary" data-command="confirm">Reset practice</button>
        <button class="text-btn" data-command="close">Cancel</button>`);
    case 'confirm':
      modal.close();
      session = { ...startSession(), sound: session.sound };
      showHint = mistakes = false;
      current = 'table';
      window.scrollTo(0, 0);
      break;
  }
  save();
  sound();
  render(['next','confirm','refill'].includes(command));
}

modal.addEventListener('close', () => { retry = null; });
modal.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.target);
  session.rules = { h17: data.get('soft') === 'h17', surrender: data.has('surrender') };
  modal.close();
  save();
  render();
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  if (d.command) return handleCommand(d.command);
  if (button.id === 'sound') {
    session.sound = !session.sound;
    save();
    sound();
    renderSound();
    return;
  }
  if (d.retry) return tryAgain(d.retry);
  if (d.cell) {
    const { heading, action, reason } = cellAdvice(...d.cell.split(':').map(Number), session.rules);
    return dialog(heading, `<h3>${title(action)}</h3><p>${reason}</p>`);
  }
  if (d.page) {
    if (d.page === current) return;
    current = d.page;
    window.scrollTo(0, 0);
  } else if (d.filter) {
    mistakes = d.filter === 'missed';
  } else if (d.action) {
    if (modal.open && retry) {
      $('.answers').innerHTML = feedback({ ...retry, action: d.action });
      return;
    }
    session = choose(session, d.action);
    showHint = false;
    save();
    sound();
  } else if (d.bet) {
    session.bet = Number(d.bet);
    modal.close();
    save();
  } else return;
  render();
});

document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
$('.stacks').innerHTML = stack(25, 8) + stack(5, 5) + stack(10, 4);
save();
render(true);
