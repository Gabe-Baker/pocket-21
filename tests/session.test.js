import test from 'node:test';
import assert from 'node:assert/strict';
import { deal } from '../engine.js';
import { advice, choose, nextRound, startSession } from '../session.js';
import { recommend } from '../strategy.js';

function rig(cards, balance = 100) {
  const session = startSession();
  const game = deal({ balance, bet: session.bet, rules: session.rules, shoe: cards.split(' ') });
  return { ...session, game };
}

test('opening lesson uses one $5 wager from $100 and a complete six-deck shoe', () => {
  const session = startSession();
  const { game } = session;
  assert.equal(game.balance, 95);
  assert.equal(game.hands[0].bet, 5);
  assert.deepEqual(game.hands[0].cards, ['KS', '6H']);
  assert.equal(game.dealer[0], '6C');
  assert.equal(advice(game).action, 'stand');
  const cards = [...game.hands[0].cards, ...game.dealer, ...game.shoe];
  assert.equal(new Set(cards).size, 52);
  for (const card of new Set(cards)) assert.equal(cards.filter(c => c === card).length, 6);
  assert.throws(() => nextRound(session), /Finish/);
});

test('only unassisted decisions count, and a hint expires after one action', () => {
  const session = rig('3D 10H 4S 8D 2C 8C');
  const first = choose({ ...session, hinted: true }, 'hit');
  assert.equal(first.hinted, false);
  assert.equal(first.attempts, 0);
  assert.equal(first.correct, 0);
  const second = choose(first, 'hit');
  assert.equal(second.attempts, 1);
  assert.equal(second.correct, 1);
  assert.equal(second.history.length, 0);
  const end = choose(second, 'stand');
  assert.deepEqual(end.history[0].decisions.map(d => d.hinted), [true, false, false]);
  assert.equal(end.attempts, 2);
  assert.equal(end.correct, 2);
  const wrong = choose(session, 'stand');
  assert.equal(wrong.attempts, 1);
  assert.equal(wrong.correct, 0);
  assert.equal(choose({ ...session, hinted: true }, 'stand').attempts, 0);
});

test('a split and double produce one settled record with replayable pre-action snapshots', () => {
  let session = rig('8S 10H 8C 8H 3D 10S 9H', 15);
  for (const action of ['split', 'double', 'stand']) session = choose(session, action);
  const [round] = JSON.parse(JSON.stringify(session.history));
  assert.equal(session.history.length, 1);
  assert.equal(round.net, 5);
  assert.equal(round.balance, 20);
  assert.deepEqual(round.hands.map(hand => hand.bet), [10, 5]);
  assert.deepEqual(round.decisions.map(d => d.cards), [['8S', '8C'], ['8S', '3D'], ['8C', '9H']]);
  assert.deepEqual(round.decisions[2].allowed, ['hit', 'stand']);
  for (const d of round.decisions) {
    assert.equal(d.up, '10H');
    assert.deepEqual(recommend(d.cards, d.up, round.rules, d.allowed), { action: d.best, reason: d.reason });
  }
});

test('a natural on the next deal settles once, preserving prior decisions and table rules', () => {
  const first = choose(rig('10D 9H 9S 8D'), 'stand');
  first.game.shoe = ['AS', '6C', 'QS', '5D', ...Array(74).fill('3C')];
  const next = nextRound({ ...first, bet: 25, rules: { h17: true, surrender: true } });
  assert.equal(next.game.phase, 'done');
  assert.deepEqual(next.history.map(r => r.number), [2, 1]);
  assert.deepEqual(next.history.map(r => r.balance), [142.5, 105]);
  assert.deepEqual(next.history.map(r => r.rules.h17), [true, false]);
  assert.deepEqual(next.history.map(r => r.decisions.length), [0, 1]);
  assert.equal(next.attempts, 1);
  assert.equal(next.correct, 1);
  assert.equal(next.game.shoe.length, 74);
});

test('below 78 cards the shoe refreshes and a smaller affordable wager replaces the old bet', () => {
  const first = choose(rig('9D 10H 8S 9C', 6), 'stand');
  assert.equal(first.game.balance, 1);
  assert.equal(first.bet, 1);
  first.game.shoe = Array(77).fill('3C');
  const next = nextRound(first);
  assert.equal(next.game.bet, 1);
  assert.equal(next.game.shoe.length, 308);
  assert.deepEqual(next.decisions, []);
});
