// A shoe is an array in draw order. Cards use rank followed by suit, e.g. 10H.
export function newShoe() {
  const cards = [];
  for (let deck = 0; deck < 6; deck++) {
    for (const suit of 'SHDC') {
      for (const rank of ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K']) {
        cards.push(rank + suit);
      }
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function value(card) {
  const rank = card.slice(0, -1);
  if (rank === 'A') return 1;
  return 'JQK'.includes(rank) ? 10 : Number(rank);
}

export function score(cards) {
  let total = 0;
  let hasAce = false;
  for (const card of cards) {
    const points = value(card);
    total += points;
    if (points === 1) hasAce = true;
  }
  const soft = hasAce && total <= 11;
  return { total: soft ? total + 10 : total, soft };
}

function draw(shoe) {
  if (!shoe.length) throw new RangeError('No cards left in shoe');
  return shoe.shift();
}

function newHand(cards, bet) {
  return { cards, bet, status: 'play', outcome: null, net: 0 };
}

export function deal({ balance, bet, shoe = newShoe(), rules }) {
  if (!Number.isFinite(balance) || !Number.isSafeInteger(bet) || bet < 1 || bet > balance) {
    throw new RangeError('Bet must be a whole dollar amount within your balance');
  }
  const remaining = shoe.slice();
  const player = [draw(remaining)];
  const dealer = [draw(remaining)];
  player.push(draw(remaining));
  dealer.push(draw(remaining));
  const hand = newHand(player, bet);
  const game = {
    balance: balance - bet, bet, shoe: remaining, dealer, hands: [hand],
    rules: { h17: false, surrender: false, ...rules },
    active: 0, phase: 'play', net: 0
  };

  // US hole-card game. Resolve naturals before offering any decisions.
  if (score(player).total === 21) hand.status = 'blackjack';
  else if (score(dealer).total === 21) hand.status = 'stand';
  return hand.status === 'play' ? game : settle(game);
}

export function legal(game) {
  if (game.phase !== 'play') return [];
  const { cards, bet } = game.hands[game.active];
  const actions = ['hit', 'stand'];
  if (cards.length !== 2) return actions;
  if (game.balance >= bet) {
    actions.push('double');
    if (game.hands.length < 4 && value(cards[0]) === value(cards[1])) actions.push('split');
  }
  if (game.hands.length === 1 && game.rules.surrender) actions.push('surrender');
  return actions;
}

export function act(game, action) {
  if (!legal(game).includes(action)) throw new RangeError('Illegal action: ' + action);
  const next = structuredClone(game);
  const hand = next.hands[next.active];
  if (action === 'split') {
    next.balance -= hand.bet;
    const sibling = newHand([hand.cards.pop()], hand.bet);
    next.hands.splice(next.active + 1, 0, sibling);
  } else if (action === 'double' || action === 'hit') {
    if (action === 'double') {
      next.balance -= hand.bet;
      hand.bet *= 2;
      hand.status = 'stand';
    }
    hand.cards.push(draw(next.shoe));
  } else {
    hand.status = action;
  }

  // Give each split hand its second card only when its turn starts.
  for (let i = next.active; i < next.hands.length; i++) {
    next.active = i;
    const current = next.hands[i];
    if (current.cards.length === 1) {
      current.cards.push(draw(next.shoe));
      if (value(current.cards[0]) === 1) current.status = 'stand';
    }
    const { total } = score(current.cards);
    if (total > 21) current.status = 'bust';
    else if (total === 21) current.status = 'stand';
    if (current.status === 'play') return next;
  }
  return settle(next);
}

function settle(game) {
  let dealer = score(game.dealer);
  if (game.hands.some(hand => hand.status === 'stand')) {
    while (dealer.total < 17 || (dealer.total === 17 && dealer.soft && game.rules.h17)) {
      game.dealer.push(draw(game.shoe));
      dealer = score(game.dealer);
    }
  }

  for (const hand of game.hands) {
    const { total } = score(hand.cards);
    if (hand.status === 'surrender') hand.outcome = 'surrender';
    else if (hand.status === 'bust') hand.outcome = 'loss';
    else if (total === dealer.total) hand.outcome = 'push';
    else if (hand.status === 'blackjack') hand.outcome = 'blackjack';
    else if (dealer.total > 21 || total > dealer.total) hand.outcome = 'win';
    else hand.outcome = 'loss';

    const multiplier = { surrender: -0.5, loss: -1, push: 0, blackjack: 1.5, win: 1 };
    hand.net = multiplier[hand.outcome] * hand.bet;
    game.net += hand.net;
    game.balance += hand.bet + hand.net;
  }
  game.phase = 'done';
  return game;
}
