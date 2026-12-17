import { score } from './engine.js';

// Total-dependent basic strategy, six decks with a dealer peek and double after split.
// https://wizardofodds.com/games/blackjack/strategy/4-decks/
function shouldSplit(rank, dealer) {
  switch (rank) {
    case 'A':
    case '8': return true;
    case '2':
    case '3':
    case '7': return dealer <= 7;
    case '4': return dealer === 5 || dealer === 6;
    case '6': return dealer <= 6;
    case '9': return dealer <= 9 && dealer !== 7;
    default: return false;
  }
}

function shouldDouble(total, soft, dealer, h17) {
  if (soft) {
    if (total === 19) return h17 && dealer === 6;
    if (total === 18) return dealer >= (h17 ? 2 : 3) && dealer <= 6;
    if (total === 17) return dealer >= 3 && dealer <= 6;
    if (total >= 15 && total <= 16) return dealer >= 4 && dealer <= 6;
    return (total === 13 || total === 14) && (dealer === 5 || dealer === 6);
  }
  if (total === 11) return dealer !== 11 || h17;
  if (total === 10) return dealer <= 9;
  return total === 9 && dealer >= 3 && dealer <= 6;
}

// Use only information visible to the player. An unavailable split is played
// as the underlying total. A blocked double can mean stand on soft 18 or 19.
export function recommend(cards, upcard, rules, allowed) {
  if (!allowed.length) return null;
  const { total, soft } = score(cards);
  const dealer = score([upcard]).total;
  const up = dealer === 11 ? 'ace' : dealer;
  const two = cards.length === 2;
  const rank = cards[0].slice(0, -1);
  const pair = two && cards[1].slice(0, -1) === rank;
  const canSplit = pair && allowed.includes('split');
  const h17Ace = rules.h17 && dealer === 11;

  if (two && !soft && rules.surrender && allowed.includes('surrender')) {
    const giveUp = (total === 15 && (dealer === 10 || h17Ace))
      || (total === 16 && dealer >= 9 && (!canSplit || h17Ace))
      || (total === 17 && h17Ace);
    if (giveUp) {
      const reason = h17Ace
        ? 'Against an ace when the dealer hits soft 17, giving up half costs less on average.'
        : `Giving up half costs less on average than playing out ${total} against the dealer’s ${up}.`;
      return { action: 'surrender', reason };
    }
  }

  if (canSplit && shouldSplit(rank, dealer)) {
    let reason = `Two hands starting with ${rank} are worth more on average against a dealer ${up}.`;
    if (rank === 'A') reason = 'Each ace gets a separate chance to make 21 with a ten or face card.';
    if (rank === '8') reason = 'Two hands starting with 8 give you better chances than one hard 16.';
    if (rank === '4') reason = 'A 5, 6 or 7 on either 4 sets you up to double against a weak dealer.';
    return { action: 'split', reason };
  }

  if (two && allowed.includes('double') && shouldDouble(total, soft, dealer, rules.h17)) {
    let reason = soft
      ? `Your ace can count as 1, so you can take advantage of the dealer’s ${up} without busting.`
      : `You can’t bust with one card, and any ten or face card turns ${total} into ${total + 10}.`;
    if (pair && rank === '5') reason = 'Keep the 5s together to double on 10, with a chance to make 20 in one card.';
    if (h17Ace) reason = 'With 11 against an ace, doubling has a small edge when the dealer hits soft 17.';
    return { action: 'double', reason };
  }

  if (soft) {
    if (total >= 19 || (total === 18 && dealer <= 8)) {
      const reason = total === 18
        ? `Soft 18 is strong enough to keep against the dealer’s ${up}.`
        : `Soft ${total} is already strong, and drawing could turn the ace into a 1.`;
      return { action: 'stand', reason };
    }
    const reason = total === 18
      ? `Against the dealer’s ${up}, try to improve soft 18 while your ace protects you from busting.`
      : `You can improve soft ${total} safely because your ace can switch from 11 to 1.`;
    return { action: 'hit', reason };
  }

  if (total >= 17) {
    let reason = `Taking another card on hard ${total} risks busting too often.`;
    if (total === 20) reason = 'Keep 20 because only 21 can beat it.';
    if (canSplit && rank === '9') reason = `Keeping 18 is stronger than splitting the 9s against the dealer’s ${up}.`;
    return { action: 'stand', reason };
  }
  if (total <= 11) {
    return { action: 'hit', reason: `You can take another card on ${total} with no chance of busting.` };
  }
  if (dealer <= 6 && (total >= 13 || dealer >= 4)) {
    return { action: 'stand', reason: `Let the dealer risk a bust with a ${up} showing instead of risking your ${total}.` };
  }
  const reason = dealer <= 3
    ? `A dealer ${up} is too strong to wait for a bust, and only a ten-value card busts 12.`
    : `Standing on ${total} needs a dealer bust, and that happens too rarely against the dealer’s ${up}.`;
  return { action: 'hit', reason };
}
