# loopsie

My full-day wrapper. It replaces typing

```
clearkmails; GausieLeaderboard toast; garbo ascend; nightcap ascend; garbo ascend; nightcap; phccsg; garbo; nightcap
```

and then fixing whatever went wrong.

Every task decides whether it's done by looking at game state or prefs, never by remembering where it got to. If something breaks, fix it and type `loopsie` again.

## Usage

```
loopsie                 # normal ascending day
loopsie path=none       # stay in aftercore today
loopsie quest=nightcap  # run just one quest
loopsie list            # show each task as done / available / not ready
loopsie garbo='target="sausage goblin"'
loopsie mode=crimbo crimbo="..."   # garbo nobarf, then crimbo with these args
loopsie completed="Nightcap/PvP"   # step around a broken task for this run
loopsie abort="Ascend/Jump the Gash" # stop just before a task
loopsie help
```

## Quests

| Quest     | When                         | Tasks                                                                                                                                                                                                                                                                     |
| --------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Breakfast | always                       | random name caps, Rain-Doh, familiar gear, the aftercore dailies (pull all, safari, daycare, extrudes, birds, ping-pong, leaves, Jick jar, peridot and training manual, ...), fortune teller, control panel, mafia `breakfast`, raffle, backup camera, seasoning, shatter |
| Crimbo    | Dec 1st to 25th              | open any unopened advent calendar sections                                                                                                                                                                                                                                |
| Aftercore | king free                    | clearkmails, garbo (`garbo ascend` before ascending), the spender if the mode has one, the second pass after the nightcap fill                                                                                                                                            |
| Run       | king not yet freed           | `phccs`                                                                                                                                                                                                                                                                   |
| Nightcap  | garbo finished for this leg  | see below                                                                                                                                                                                                                                                                 |
| Ascend    | out of turns and nightcapped | `phccs_gash softcore class="Seal Clubber"`                                                                                                                                                                                                                                |

Nightcap serves both aftercore legs, picking its tasks by leg:

- before ascending: PvP, Stooper, vamp out, daycare, day shortener, Cooler Yeti, CONSUME NIGHTCAP (fill), CONSUME NIGHTCAP, MayDay
- last leg of the day: PvP, Stooper, Cooler Yeti, CONSUME NIGHTCAP, Aug 13th, pull all, toast from closet and storage into the display case, Pirate Bellow, cargo pocket, sausages, clip art, Incredible Self-Esteem, closet anything worth stealing, swim sprints, hop to BAfH, nightwear

The engine always takes the first available task, so the second garbo pass slots in after the fill and Ascend waits for the end of Nightcap. The final CONSUME NIGHTCAP waits until you're out of adventures, so `loopsie quest=nightcap` won't overdrink with turns left. It stops and says what it's waiting on.

Breakfast and bedtime extras are optional: if one fails, loopsie says why and carries on with the day.

Things that can't be read from game state (did pvp_mab finish? did CONSUME run?) set a flag in `_loopsieDone` only once the command succeeds. Most flags are keyed to the ascension number so the pre- and post-ascension legs each get their own garbo, PvP and nightcap.

After every task, if Stooper is holding the last point of liver and something swapped it out, it goes back in so the day never ends accidentally overdrunk.

## Modes

`mode=farm` (the default) spends turns with garbo, except on Halloween, where it switches by itself to `garbo nobarf` for the free fights and dailies and then `freecandy` for the turns. `mode=crimbo` does the same with `crimbo <crimbo=...>` instead of freecandy. `garbo=` extras are added to every garbo call in all modes.

When something other than garbo spends the turns, it runs at both points garbo would: after the first garbo, and again after the pre-ascension fill. A spender that exits with turns left counts as a failure. On Halloween "out of turns" means fewer than five.

## Mafia setup

```
set loginScript=loopsie quest=breakfast
set kingLiberatedScript=
```

Breakfast runs at login and again whenever loopsie runs, so the post-CS leg picks up what the king being freed opens up. Other characters only get mafia's `breakfast`, and devster gets nothing. If loopsie relogs part way through, the login run sees it's already going and leaves it alone.

## Relay page

`relay_loopsie` shows today's profit buckets and where the display case's toast sits on the [museum](https://museum.loathers.net) leaderboard, with the ten collectors either side. The museum snapshots once a day, so everyone else's counts can be a day old while yours is live.

## Differences from doing it by hand

- When garbo is copying cockroaches it won't start PirateRealm on 40 turns or fewer (usually straight after CS) and stops to ask about switching targets. loopsie works out how many turns garbo will find on its own first (hourglass, extra time, clocks and so on, using garbo's own price rules) and drinks only as many astral pilsners as it takes to clear 40, opening the six-pack if needed.

- Aug 13th, pull all, the bedtime dailies and nightwear only run in the last leg of the day. Before ascending they either waste a daily (Offhand Remarkable doesn't survive the gash) or just get repeated at bedtime.
- Refuses to start within `rolloverbuffer` minutes of rollover.
- Prints a per-bucket meat/items/turns/minutes summary (from looper) and tomorrow's turn count.

## Building

```
yarn install
yarn build          # dist/scripts/loopsie/loopsie.js
yarn install-mafia ~/KoLmafia  # symlink dist/scripts/loopsie into mafia
```

Pushes to `main` publish `dist` to the `release` branch, so mafia can `git checkout` the release branch once this is on GitHub.
