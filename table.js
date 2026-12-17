import { legal, score } from './engine.js';
import { advice } from './session.js';
import { card, icon, stack } from './visuals.js';

export const title = word => word[0].toUpperCase() + word.slice(1);
export const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 });
export const change = n => (n < 0 ? '−' : n > 0 ? '+' : '') + money(Math.abs(n));
export const ruleName = rules => rules.h17 ? 'H17' : 'S17';
export const number = n => String(n).padStart(2, '0');

function total(cards) {
  const { total, soft } = score(cards);
  return total > 21 ? 'Bust · ' + total : (soft && cards.length > 1 && total < 21 ? 'Soft ' : '') + total;
}

export function fan(cards) {
  const step = Math.min(0.8, 2.15 / Math.max(cards.length - 1, 1));
  return `<div class="fan" style="--step:${step};--count:${cards.length}">${cards.map(card).join('')}</div>`;
}

function player(game) {
  const split = game.hands.length > 1;
  return game.hands.map(({ cards, bet, net }, i) => {
    const active = game.phase === 'play' && i === game.active;
    const label = split ? (game.phase === 'done' ? change(net) : `#${i + 1} · ${money(bet)}`) : 'You';
    return `<div class="hand ${active ? 'active' : ''}">
      ${fan(cards)}
      <div class="label">${label} <strong>${total(cards)}</strong></div>
    </div>`;
  }).join('');
}

function result(game) {
  if (game.hands.length > 1) return 'Round total';
  const hand = game.hands[0];
  if (hand.status === 'bust') return 'You bust';
  if (hand.outcome === 'loss' && game.dealer.length === 2 && score(game.dealer).total === 21) return 'Dealer blackjack';
  if (hand.outcome === 'win' && score(game.dealer).total > 21) return 'Dealer busts';
  return { win: 'You win', loss: 'Dealer wins', blackjack: 'Blackjack!', push: 'Push', surrender: 'Surrender' }[hand.outcome];
}

export function feedback({ action, best, reason }) {
  const correct = action === best;
  return `<div class="coach ${correct ? 'right' : 'miss'}">
    <b>${icon(correct ? 'check' : 'bulb')}${correct ? title(best) + ' was right' : 'Better play · ' + title(best)}</b>
    <p>${reason}</p></div>`;
}

function middle(session, showHint) {
  const { game, decisions } = session;
  if (game.phase === 'done') {
    return `<div class="verdict">${result(game)} <b class="${game.net < 0 ? 'negative' : 'positive'}">${change(game.net)}</b></div>`;
  }
  if (showHint) {
    const { action, reason } = advice(game);
    return `<div class="coach"><b>${icon('bulb')}Try ${title(action)}</b><p>${reason}</p></div>`;
  }
  if (decisions.length) return feedback(decisions.at(-1));
  return `<div class="imprint"><b>Blackjack pays 3 to 2</b><span>Dealer ${game.rules.h17 ? 'hits' : 'stands on'} soft 17</span></div>`;
}

export function moves(allowed, surrender = false) {
  const actions = ['hit', 'stand', 'double', 'split'];
  if (surrender) actions.push('surrender');
  return actions.map(action =>
    `<button class="move ${action}" data-action="${action}" ${allowed.includes(action) ? '' : 'disabled'}>
      ${icon(action)}${title(action)}
    </button>`).join('');
}

function review(session) {
  const decision = session.decisions.at(-1);
  if (decision) return feedback(decision);
  const outcome = session.game.hands[0].outcome;
  const detail = {
    blackjack: 'An ace and a ten-value card on the deal pay 3 to 2.',
    push: 'Two blackjacks tie. Your bet is returned.',
    loss: 'The dealer has a natural 21. The hand ends before your turn.'
  };
  return `<div class="coach"><b>No decision needed</b><p>${detail[outcome]}</p></div>`;
}

const el = id => document.getElementById(id);

export function renderTable(session, showHint, animate = false) {
  const { game, number: n, bet } = session;
  const done = game.phase === 'done';
  const empty = done && game.balance < 1;
  const stake = game.hands.reduce((sum, hand) => sum + hand.bet, 0);
  const shown = done ? game.dealer : [game.dealer[0]];
  const totalFunds = game.balance + (done ? 0 : stake);
  el('table').classList.toggle('done', done);
  el('table').classList.toggle('dealing', animate);
  el('round').innerHTML = `<span>Hand ${number(n)}</span><small>Practice</small>`;
  el('dealer').innerHTML = `<div class="label">Dealer <strong>${total(shown)}</strong></div>${fan(done ? shown : [...shown, null])}`;
  el('player').dataset.hands = game.hands.length;
  el('player').innerHTML = player(game);
  el('message').innerHTML = middle(session, showHint);
  el('message').parentElement.classList.toggle('coaching', !done && (showHint || session.decisions.length > 0));

  el('funds').innerHTML = `
    <div class="bank"><small>Bankroll</small><strong>${money(totalFunds)}</strong></div>
    ${empty ? '' : `<button data-command="bet" class="bet" aria-label="Change next bet" title="Change next bet">
      ${stack(done ? bet : stake)}<span><small>${done ? 'Next bet' : 'In play'}</small><strong>${money(done ? bet : stake)}${icon('down')}</strong></span>
    </button>`}`;
  el('actions').innerHTML = done ? review(session) : moves(legal(game), game.rules.surrender);
  el('assist').innerHTML = done
    ? `<button class="primary" data-command="${empty ? 'refill' : 'next'}">${empty ? 'Refill $100' : 'Next hand'}${icon('arrow')}</button>`
    : `<button class="hint" data-command="hint" aria-pressed="${showHint}">${icon('bulb')}${showHint ? 'Hide hint' : 'Hint'}</button>`;
}
