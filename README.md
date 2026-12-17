# Pocket 21

A pocket-sized blackjack trainer that explains each decision and lets you practice a missed play again. It uses simulated chips only. You start with $100, including a $5 bet already on the table.

## Run locally

Serve the repository root over HTTP. No build or dependency installation is needed.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000) in a modern browser. The app uses native JavaScript modules, so opening the HTML directly from disk won't work. The same files work on a static host under a subdirectory.

Run the test suite with Node.js 20 or newer.

```sh
node --test
```

## Practice

- **Table** opens with a hard 16 against a dealer 6. The hidden card and subsequent draws come from a shuffled six-deck shoe. Tap the chip to set the next bet to $1, $5, $10 or $25. The bankroll includes all chips currently in play.
- **Hint** explains the best available move. Each unassisted decision counts toward accuracy, independent of the payout. History retries and decisions made after requesting a hint do not affect that score.
- **History** keeps the last 100 completed rounds. Expand one to see every decision and try it again with the same options. Session totals include older rounds.
- **Strategy** shows the first-decision chart for the selected table rules. Tap a cell for an explanation. The live coach also accounts for available chips, previous actions and split restrictions.
- **Casino guide** walks through joining a face-up table, buying in, hand signals, payouts and leaving.
- **Table settings** change the chart immediately and the table on the next deal. Reset clears local practice progress and restores the starting rules and bankroll.

The current hand, remaining shoe, settings and history are saved in this browser's local storage. Clearing site data erases progress. There is no account, analytics service or server-side sync.

## Table rules

The dealer checks for blackjack before player decisions. A natural pays 3 to 2. Other wins pay even money. The dealer stands on soft 17 by default. Switch to hitting soft 17 or enable late surrender in settings. Surrender returns half the initial wager.

Double on any first two cards, including after a split. Split equal values up to four hands. Split aces get one card each and cannot be split again. A split 21 is an ordinary 21. A new shoe starts between rounds when fewer than 78 cards remain. Insurance and side bets are excluded.

The coach uses total-dependent basic strategy. It never uses hidden cards. Correct play can still lose.

## References

- [Wizard of Odds — four to eight deck basic strategy](https://wizardofodds.com/games/blackjack/strategy/4-decks/)
- [Wizard of Odds — surrender decisions](https://wizardofodds.com/games/blackjack/surrender/)
- [MGM Resorts — guide to blackjack](https://www.mgmresorts.com/en/gamesense/guide-to-blackjack.html)
- [OLG PlaySmart — blackjack etiquette](https://www.playsmart.ca/table-games/blackjack/etiquette/)
