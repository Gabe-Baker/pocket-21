import test from 'node:test';
import assert from 'node:assert/strict';
import { act, deal, legal, newShoe, score } from '../engine.js';

function start(cards, options = {}) {
  return deal({ balance: 100, bet: 5, shoe: cards.split(' '), ...options });
}

test('six decks, each rank and suit represented six times', () => {
  const shoe = newShoe();
  assert.equal(shoe.length, 312);
  assert.equal(new Set(shoe).size, 52);
  for (const card of new Set(shoe)) {
    assert.match(card, /^(?:[2-9AJQK]|10)[SHDC]$/);
    assert.equal(shoe.filter(other => other === card).length, 6);
  }
});

test('only one ace can count as eleven, and it can revert to one', () => {
  assert.deepEqual(score(['AS', 'AH', 'AC', '8S']), { total: 21, soft: true });
  assert.deepEqual(score(['AS', 'AH', 'AC', '8S', '10C']), { total: 21, soft: false });
  assert.deepEqual(score(['2H', 'QD', 'KS']), { total: 22, soft: false });
});

test('reject invalid wagers, preserve input shoe and previous state', () => {
  for (const bet of [0, -1, 1.1, 101, NaN]) {
    assert.throws(() => start('8S 4D 9S JC', { bet }), RangeError);
  }
  const shoe = ['8S', '4D', '9S', 'JC', '8H'];
  const game = deal({ balance: 5, bet: 5, shoe });
  assert.equal(shoe.length, 5);
  assert.equal(game.balance, 0);
  assert.deepEqual(legal(game), ['hit', 'stand']);
  assert.throws(() => act(game, 'double'), RangeError);
  const result = act(game, 'stand');
  assert.deepEqual(game.shoe, ['8H']);
  assert.equal(game.hands[0].outcome, null);
  assert.equal(result.balance, 10);
  assert.deepEqual(legal(result), []);
  assert.throws(() => act(result, 'hit'), RangeError);
});

test('peek resolves both naturals, pays 3:2 only for a sole player natural', () => {
  for (const [cards, outcome, balance] of [
    ['AS 3D QD 4H', 'blackjack', 107.5],
    ['8C AH 8D 10S', 'loss', 95],
    ['AS KS 10H AC', 'push', 100]
  ]) {
    const game = start(cards, { rules: { surrender: true } });
    assert.equal(game.phase, 'done');
    assert.equal(game.hands[0].outcome, outcome);
    assert.equal(game.balance, balance);
    assert.equal(game.net, balance - 100);
    assert.deepEqual(legal(game), []);
  }
});

test('dealer hits soft 17 only when configured, and always stands on hard 17', () => {
  const shoe = '10H AS 8S 6D 10S';
  const stand = act(start(shoe), 'stand');
  const hit = act(start(shoe, { rules: { h17: true } }), 'stand');
  assert.deepEqual(stand.dealer, ['AS', '6D']);
  assert.deepEqual(hit.dealer, ['AS', '6D', '10S']);
  assert.equal(hit.net, 5);
});

test('late surrender is optional and only available before hitting or splitting', () => {
  const options = { rules: { surrender: true } };
  const game = start('8S 10S 8D 7D 2S', options);
  assert.equal(act(game, 'surrender').balance, 97.5);
  assert.deepEqual(legal(act(game, 'hit')), ['hit', 'stand']);
  assert.deepEqual(legal(act(game, 'split')), ['hit', 'stand', 'double']);
  assert.throws(() => act(start('8S 10S 8D 7D'), 'surrender'), RangeError);
});

test('a bust loses immediately, a hit to 21 auto-stands and pays even money', () => {
  const bust = act(start('9C 6H 6C 5S KS'), 'hit');
  assert.equal(bust.net, -5);
  assert.equal(bust.hands[0].status, 'bust');
  const win = act(start('9C 10H 6C 9S 6D'), 'hit');
  assert.equal(win.net, 5);
  assert.equal(win.phase, 'done');
});

test('double takes exactly one card and settles both stakes, even on a bust', () => {
  const game = act(start('5D 10D 6C 7H 2S'), 'double');
  assert.equal(game.hands[0].bet, 10);
  assert.equal(game.balance, 90);
  assert.equal(act(start('5D 10D 8C 7H QD'), 'double').balance, 90);
  assert.equal(act(start('5D 10D 6C 7H 6D'), 'double').balance, 100);
});

test('split hands play in order, allow another double if funded and settle separately', () => {
  const game = act(start('8S 10H 8C 8H 3D 10S 9H', { balance: 15 }), 'split');
  assert.equal(game.balance, 5);
  assert.deepEqual(game.hands.map(h => h.cards), [['8S', '3D'], ['8C']]);
  const second = act(game, 'double');
  assert.equal(second.active, 1);
  assert.deepEqual(legal(second), ['hit', 'stand']);
  const result = act(second, 'stand');
  assert.deepEqual(result.hands.map(h => h.net), [10, -5]);
  assert.equal(result.net, 5);
  assert.equal(result.balance, 20);
});

test('split aces receive one card each and 21 is not a natural', () => {
  const result = act(start('AS 10H AD 7C KS AH'), 'split');
  assert.equal(result.phase, 'done');
  assert.deepEqual(result.hands.map(h => h.net), [5, -5]);
  assert.equal(result.balance, 100);
});

test('splits compare card value and stop after four hands', () => {
  assert.ok(legal(start('KD 10C JH 8H')).includes('split'));
  assert.ok(!legal(start('KD 10C 9H 8H')).includes('split'));
  let game = start('8S 10H 8C 8D 8H 8D 8C 10D 9C 10C');
  for (let i = 0; i < 3; i++) game = act(game, 'split');
  assert.equal(game.hands.length, 4);
  assert.throws(() => act(game, 'split'), RangeError);
  for (let i = 0; i < 4; i++) game = act(game, 'stand');
  assert.equal(game.balance, 90);
  assert.deepEqual(game.hands.map(h => h.outcome), ['loss', 'push', 'loss', 'push']);
});
