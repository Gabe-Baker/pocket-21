import test from 'node:test';
import assert from 'node:assert/strict';
import { deal, legal } from '../engine.js';
import { recommend } from '../strategy.js';

const basic = ['hit', 'stand'];
const full = [...basic, 'double', 'split', 'surrender'];
const upcards = ['2C', '3C', '4C', '5C', '6C', '7C', '8C', '9C', '10C', 'AC'];
const letters = { hit: 'H', stand: 'S', double: 'D', split: 'P', surrender: 'R' };

function row(hand, rules, allowed = full) {
  return upcards.map(upcard => {
    const decision = recommend(hand.split(' '), upcard, rules, allowed);
    assert.ok(decision.reason.length > 0 && decision.reason.length <= 100, decision.reason);
    return letters[decision.action];
  }).join('');
}

for (const h17 of [false, true]) {
  const rule = h17 ? 'H17' : 'S17';
  test(`${rule} hard, soft and pair rows match the basic strategy chart without surrender`, () => {
    const chart = {
      '3D 5H': 'HHHHHHHHHH',
      '4D 5H': 'HDDDDHHHHH',
      '4D 6H': 'DDDDDDDDHH',
      '4D 7H': h17 ? 'DDDDDDDDDD' : 'DDDDDDDDDH',
      '2D KH': 'HHSSSHHHHH',
      '3D KH': 'SSSSSHHHHH',
      '4D KH': 'SSSSSHHHHH',
      '5D KH': 'SSSSSHHHHH',
      '6D KH': 'SSSSSHHHHH',
      '7D KH': 'SSSSSSSSSS',
      'AD 2H': 'HHHDDHHHHH',
      'AD 3H': 'HHHDDHHHHH',
      'AD 4H': 'HHDDDHHHHH',
      'AD 5H': 'HHDDDHHHHH',
      'AD 6H': 'HDDDDHHHHH',
      'AD 7H': h17 ? 'DDDDDSSHHH' : 'SDDDDSSHHH',
      'AD 8H': h17 ? 'SSSSDSSSSS' : 'SSSSSSSSSS',
      'AD 9H': 'SSSSSSSSSS',
      '2D 2H': 'PPPPPPHHHH',
      '3D 3H': 'PPPPPPHHHH',
      '4D 4H': 'HHHPPHHHHH',
      '5D 5H': 'DDDDDDDDHH',
      '6D 6H': 'PPPPPHHHHH',
      '7D 7H': 'PPPPPPHHHH',
      '8D 8H': 'PPPPPPPPPP',
      '9D 9H': 'PPPPPSPPSS',
      'KD JH': 'SSSSSSSSSS',
      'AD AH': 'PPPPPPPPPP'
    };
    for (const [hand, moves] of Object.entries(chart)) {
      assert.equal(row(hand, { h17, surrender: false }), moves, hand);
    }
  });

  test(`${rule} late surrender respects split eights and availability`, () => {
    const rules = { h17, surrender: true };
    assert.equal(row('KD 5H', rules), h17 ? 'SSSSSHHHRR' : 'SSSSSHHHRH');
    assert.equal(row('KD 6H', rules), 'SSSSSHHRRR');
    assert.equal(row('KD 7H', rules), h17 ? 'SSSSSSSSSR' : 'SSSSSSSSSS');
    assert.equal(row('8D 8H', rules), h17 ? 'PPPPPPPPPR' : 'PPPPPPPPPP');
    assert.equal(row('8D 8H', rules, [...basic, 'surrender']), 'SSSSSHHRRR');
    assert.equal(row('7D 9H', rules, basic), 'SSSSSHHHHH');
    assert.equal(row('7D 6H 3D', rules), 'SSSSSHHHHH');
    assert.equal(row('AD 5H', rules), 'HHDDDHHHHH');
  });
}

test('unavailable doubles and splits use the underlying total', () => {
  const rules = { h17: true };
  assert.equal(row('AD 6H', rules, basic), 'HHHHHHHHHH');
  assert.equal(row('AD 7H', rules, basic), 'SSSSSSSHHH');
  assert.equal(row('AD 8H', rules, basic), 'SSSSSSSSSS');
  assert.equal(row('5D 6H', rules, basic), 'HHHHHHHHHH');
  assert.equal(row('8D 8H', rules, basic), 'SSSSSHHHHH');
  assert.equal(row('AD AH', rules, basic), 'HHHHHHHHHH');
  assert.equal(row('AD AH 6D', rules), 'SSSSSSSHHH');
  assert.equal(row('AD 8H 3D', rules), 'HHSSSHHHHH');
});

test('every initial decision is legal with or without funds for a second bet', () => {
  const ranks = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'];
  for (const balance of [5, 10]) {
    for (const first of ranks) {
      for (const second of ranks) {
        for (const up of ranks) {
          const shoe = [first + 'H', up + 'C', second + 'D', '3S'];
          const game = deal({ balance, bet: 5, rules: { h17: true, surrender: true }, shoe });
          const actions = legal(game);
          const advice = recommend(game.hands[0].cards, game.dealer[0], game.rules, actions);
          if (game.phase === 'done') assert.equal(advice, null);
          else assert.ok(actions.includes(advice.action), shoe.join(' '));
        }
      }
    }
  }
});
