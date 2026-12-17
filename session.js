import { act, deal, legal, newShoe } from './engine.js';
import { recommend } from './strategy.js';

export const chips = [1, 5, 10, 25];
const maxHistory = 100;

export function startSession() {
  // Begin with a useful teaching example. The hole card and all draws are random.
  const shoe = newShoe();
  const opening = ['KS', '6C', '6H'];
  for (const card of opening) shoe.splice(shoe.indexOf(card), 1);
  const rules = { h17: false, surrender: false };
  return {
    rules, bet: 5, sound: false, history: [], number: 1,
    game: deal({ balance: 100, bet: 5, rules, shoe: opening.concat(shoe) }),
    decisions: [], hinted: false, attempts: 0, correct: 0
  };
}

export function advice(game) {
  return recommend(game.hands[game.active].cards, game.dealer[0], game.rules, legal(game));
}

function record(session) {
  const { game, decisions, history, number } = session;
  if (game.phase !== 'done') return session;
  const { net, dealer, hands, rules, balance } = game;
  const round = { number, net, dealer, hands, rules, balance, decisions };
  return {
    ...session,
    history: [round, ...history].slice(0, maxHistory),
    bet: session.bet <= balance ? session.bet : 1
  };
}

export function choose(session, action) {
  const { game, decisions, hinted } = session;
  const next = act(game, action);
  const { action: best, reason } = advice(game);
  const decision = {
    cards: game.hands[game.active].cards,
    up: game.dealer[0], allowed: legal(game), action, best, reason, hinted
  };
  return record({
    ...session, game: next, hinted: false, decisions: [...decisions, decision],
    attempts: session.attempts + Number(!hinted),
    correct: session.correct + Number(!hinted && action === best)
  });
}

export function nextRound(session) {
  const { game, rules, bet } = session;
  if (game.phase !== 'done') throw new Error('Finish the current hand first.');
  const shoe = game.shoe.length < 78 ? newShoe() : game.shoe;
  return record({
    ...session, number: session.number + 1, decisions: [], hinted: false,
    game: deal({ balance: game.balance, rules, bet, shoe })
  });
}
