import { recommend } from './strategy.js';
import { score } from './engine.js';
import { change, money, number, ruleName, title } from './table.js';
import { icon } from './visuals.js';

const symbols = { H: '♥', D: '♦', C: '♣', S: '♠' };
const ranks = cards => cards.map(c => c.slice(0,-1) + symbols[c.at(-1)]).join(' ');
const heading = (name, subtitle) => `<h2>${name}</h2><p class="subtitle">${subtitle}</p>`;

function decisionRow(d, round, i) {
  const missed = d.best !== d.action;
  return `<div class="entry">
    <strong>${ranks(d.cards)} vs ${ranks([d.up])}</strong>
    <p class="${missed ? 'negative' : 'positive'}">You chose ${title(d.action)}${missed ? ' · Best move was ' + title(d.best) : ' · Correct'}${d.hinted ? ' · Hint used' : ''}</p>
    <p>${d.reason}</p>
    <button class="retry" data-retry="${round}:${i}">${icon('replay')}Try again</button></div>`;
}

export function historyPage(session, mistakes) {
  const { history, attempts, correct } = session;
  const accuracy = attempts ? Math.round(100 * correct / attempts) + '%' : '—';
  const count = session.number - Number(session.game.phase === 'play');
  const rounds = history.filter(r => !mistakes || r.decisions.some(d => d.best !== d.action));
  return `${heading('Hand history', 'Accuracy measures decisions made without a hint, regardless of the payout.')}
    <div class="totals">
      <div><strong>${count}</strong>Rounds</div><div><strong>${correct} / ${attempts}</strong>Correct</div>
      <div><strong>${accuracy}</strong>Accuracy</div>
    </div>
    <div class="tabs"><button data-filter="all" aria-pressed="${!mistakes}">All rounds</button><button data-filter="missed" aria-pressed="${mistakes}">Mistakes</button></div>
    ${rounds.map(round => `<details>
      <summary><b>Hand ${number(round.number)}</b>
        <span class="summary-meta">${round.decisions.length ? round.decisions.filter(d=>d.action===d.best).length + '/' + round.decisions.length + ' correct' : 'Natural'}</span>
        <strong class="${round.net < 0 ? 'negative' : 'positive'}">${change(round.net)}</strong>${icon('down')}</summary>
      <div class="details">
        <p>${ruleName(round.rules)} · Dealer ${ranks(round.dealer)} (${score(round.dealer).total})</p>
        ${round.hands.map(hand => `<p>You · ${ranks(hand.cards)} (${score(hand.cards).total}) · ${money(hand.bet)} bet · ${title(hand.outcome)}</p>`).join('')}
        ${round.decisions.map((d, i) => decisionRow(d, round.number, i)).join('')}
      </div></details>`).join('') || `<div class="empty"><p>${history.length ? 'No mistakes in your recent rounds.' : 'Finish a hand to see the cards and review each move.'}</p>
        <button class="primary" data-page="table">Back to table ${icon('arrow')}</button></div>`}
    <p class="footnote">The last 100 rounds are kept on this device. Retries don’t affect your stats or bankroll.</p>`;
}

const upcards = ['2','3','4','5','6','7','8','9','10','A'];
const sections = [
  ['Pairs', upcards.map(v => [v + '+' + v, v, v])],
  ['Soft', upcards.slice(0,-2).map(v => ['A+' + v, 'A', v])],
  ['Hard', [['≤ 8', 3, 5], ['9', 4, 5], ['10', 4, 6], ['11', 5, 6],
    ...[12, 13, 14, 15, 16, 17, 18].map(n => [n === 18 ? '18+' : n, 10, n-10])]]
];
const codes = { hit:'H', stand:'S', double:'D', split:'P', surrender:'R' };
export function cellAdvice(group, row, col, rules) {
  const [label, a, b] = sections[group][1][row];
  const up = upcards[col];
  const available = ['hit','stand','double','split','surrender'];
  const advice = recommend([a+'H',b+'S'], up+'D', rules, available);
  return { ...advice, heading: `${sections[group][0]} ${label} vs ${up}` };
}

export function strategyPage(rules) {
  return `${heading('Basic strategy', 'Find your hand on the left and the dealer’s card across the top. Tap a play to see why.')}
    <button class="rules-link" data-command="settings">6 decks · ${ruleName(rules)} · ${rules.surrender ? 'Late' : 'No'} surrender ${icon('settings')}</button>
    <div class="key">${Object.entries(codes).filter(([a]) => a !== 'surrender' || rules.surrender)
      .map(([action, code]) => `<span><b class="code ${code}">${code}</b> ${title(action)}</span>`).join('')}</div>
    ${sections.map(([group, rows], g) => `
      <table aria-label="${group} strategy"><thead><tr><th scope="col">${group}</th>${upcards.map(n=>`<th scope="col">${n}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label], r) => `<tr><th scope="row">${label}</th>${upcards.map((_, c) => {
        const {action,heading} = cellAdvice(g,r,c,rules);
        const code = codes[action];
        return `<td><button class="code ${code}" aria-label="${heading}, ${action}" data-cell="${g}:${r}:${c}">${code}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`).join('')}
      <p class="footnote">Use 10 for J, Q or K. A soft hand counts an ace as 11. An initial ace and a ten-value card make blackjack automatically.</p>
      <p class="footnote">This chart assumes a first decision with enough chips. If you can’t split, use the total. If you can’t double, hit except on soft 18 or 19, where you stand. If you can’t surrender, check the chart with surrender off.</p>`;
}

const guide = [
  ['Pick a table', 'Check the minimum and the blackjack payout printed on the felt. A $10 blackjack earns $15 at 3:2 or $12 at 6:5. Ask whether the dealer hits soft 17 (H17) or stands (S17). Set a time and spending limit before sitting down.'],
  ['Buy in and place a bet', 'Wait for a break between hands. Ask “Can I join?” Lay cash flat outside the betting circle and ask the dealer for chips. Put your bet in the circle before the deal. Leave that stack alone until the hand ends.'],
  ['Read your cards', 'Beat the dealer without going over 21. Face cards count as 10. An ace counts as 11 if it fits, or 1 if it doesn’t. A hand with an ace counted as 11 is soft. For example, A + 5 is soft 16. Draw a 10 and it becomes hard 16.'],
  ['Signal your move', `At a face-up table, leave the cards on the felt. Keep your phone put away. If you’re unsure, ask the dealer how to signal before acting.
    <dl><dt>Hit</dt><dd>Tap the felt to ask for another card.</dd>
    <dt>Stand</dt><dd>Wave a flat hand over your cards to keep your total.</dd>
    <dt>Double</dt><dd>Place a matching bet beside the first one and raise one finger. You get one more card.</dd>
    <dt>Split</dt><dd>Place a matching bet beside the first one and show two fingers in a V. Play each hand separately.</dd>
    <dt>Surrender</dt><dd>Ask whether late surrender is offered. Say “surrender” on your first two cards to give up half the bet after the blackjack check.</dd></dl>`],
  ['Understand the payout', 'A normal win earns your bet back plus the same amount. A tie, or push, returns your bet. Blackjack means an ace and a ten-value card on the original deal. A 21 after a split pays like a regular win. Basic strategy skips insurance, even money and side bets.'],
  ['Leave the table', 'Between rounds, take your remaining chips. With a large stack, ask “Can I color up?” to swap small chips for larger ones. Exchange the chips for cash at the cashier’s cage. Stop at your limit, even after a loss.']
];

export function guidePage() {
  return `${heading('Casino guide','Your first visit to a face-up U.S. blackjack table. House rules and signals vary.')}
    ${guide.map(([name, text],i) => `<details ${i===0 ? 'open' : ''}>
      <summary><span class="step">${number(i+1)}</span>${name}${icon('down')}</summary>
      <div class="details">${text}</div>
    </details>`).join('')}
    <p class="footnote">Practice chips only. Basic strategy can reduce the house edge. Even the right move can lose.</p>
    <button class="secondary" data-page="table">Back to table ${icon('arrow')}</button>`;
}
