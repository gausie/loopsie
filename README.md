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
loopsie quest=nightcap,bedtime  # or a few
loopsie list            # show each task as done / available / not ready
loopsie garbo='target="sausage goblin"'
loopsie mode=crimbo crimbo="..."   # garbo nobarf, then crimbo with these args
loopsie completed="Nightcap/PvP"   # step around a broken task for this run
loopsie abort="Ascend/Jump the Gash" # stop just before a task
loopsie help
```

## Quests

| Quest     | When                         | Tasks                                                                                                                                                                                                     |
| --------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Breakfast | not the dev multi            | mafia `breakfast`                                                                                                                                                                                         |
| Dailies   | gausie                       | random name caps, Rain-Doh, familiar gear, fortune teller, control panel, fisherman's sacks, raffle, backup camera, seasoning, shatter                                                                    |
| Errands   | gausie, out of Ronin         | the dailies that need the mall or Hagnk's: pull all, safari, daycare, extrudes, birds, hourglass, lathe, pompeii, ping-pong, leaves, Jick jar, peridot, training manual, clover, ...                      |
| Crimbo    | Dec 1st to 25th              | open any unopened advent calendar sections                                                                                                                                                                |
| Aftercore | king free                    | clearkmails, in the last leg drive the Asdon Observantly and swap it for the train set, garbo (`garbo ascend` before ascending), the spender if the mode has one, the second pass after the nightcap fill |
| Run       | king not yet freed           | `phccs`                                                                                                                                                                                                   |
| Nightcap  | this leg's turns spent       | PvP, Stooper, Cooler Yeti, a second spend for the turns those hand out, CONSUME NIGHTCAP; before ascending also vamp out, daycare, day shortener and MayDay                                               |
| Bedtime   | last leg, nightcapped        | Aug 13th, pull all, toast into the display case, Pirate Bellow, cargo pocket, sausages, clip art, Incredible Self-Esteem, closet anything worth stealing, swim sprints, hop to BAfH, nightwear            |
| Ascend    | out of turns and nightcapped | `phccs_gash softcore class="Seal Clubber"`                                                                                                                                                                |

The engine always takes the first available task, so the second garbo pass slots in after Stooper and the Yeti and Ascend waits for the end of Nightcap. The final CONSUME NIGHTCAP waits until you're out of adventures, so `loopsie quest=nightcap` won't overdrink with turns left. It stops and says what it's waiting on.

Dailies, errands and bedtime extras are optional: if one fails, loopsie says why and carries on with the day.

Things that can't be read from game state (did pvp_mab finish? did CONSUME run?) set a flag in `_loopsieDone` only once the command succeeds. Most flags are keyed to the ascension number so the pre- and post-ascension legs each get their own garbo, PvP and nightcap.

After every task, if Stooper is holding the last point of liver and something swapped it out, it goes back in so the day never ends accidentally overdrunk.

## Modes

`mode=farm` (the default) spends turns with garbo, except on Halloween, where it switches by itself to `garbo nobarf` for the free fights and dailies and then `freecandy` for the turns. `mode=crimbo` does the same with `crimbo <crimbo=...>` instead of freecandy. `garbo=` extras are added to every garbo call in all modes.

When something other than garbo spends the turns, it runs at both points garbo would: after the first garbo, and again for the turns Stooper and the Yeti hand out before the nightcap. A spender that exits with turns left counts as a failure. On Halloween "out of turns" means fewer than five.

## Mafia setup

```
set loginScript=loopsie quest=breakfast,dailies,errands
set kingLiberatedScript=
```

The morning quests run at login and again whenever loopsie runs, so the post-CS leg picks up what the king being freed opens up. Other characters only get mafia's `breakfast`, and devster gets nothing. If loopsie relogs part way through, the login run sees it's already going and leaves it alone.

## Relay page

`relay_loopsie` shows today's profit buckets and where the display case's toast sits on the [museum](https://museum.loathers.net) leaderboard, with the ten collectors either side. The museum snapshots once a day, so everyone else's counts can be a day old while yours is live.

## Differences from doing it by hand

- When garbo is copying cockroaches it won't start PirateRealm on 40 turns or fewer (usually straight after CS) and stops to ask about switching targets. loopsie works out how many turns garbo will find on its own first (hourglass, extra time, clocks and so on, using garbo's own price rules) and drinks only as many astral pilsners as it takes to clear 40, opening the six-pack if needed.

- Aug 13th, pull all, the bedtime dailies and nightwear only run in the last leg of the day. Before ascending they either waste a daily (Offhand Remarkable doesn't survive the gash) or just get repeated at bedtime.
- Refuses to start within `rolloverbuffer` minutes of rollover.
- Prints a per-bucket meat/items/turns/minutes summary (from looper) and tomorrow's turn count.

## Other wrappers

For other cool wrapper scripts, see:

- [halfloop](https://github.com/pstalcup/halfloop) by ReveRKiller (#892618)
- [candywrapper](https://github.com/Ignose/candywrapper) by Seraphiii (#1829137)
- [looper](https://github.com/MrFizzyBubbs/looper) by MrFizzyBubbs (#2460823)
- [allday](https://github.com/ajcoppa/allday) by zincaito (#2125208)
- [loop](https://github.com/Kasekopf/loop) by Kasekopf (#1210810)
- [dc6s](https://github.com/ktpolanski/dc6s) by DanceCommander6 (#1892258)

## Building

```
yarn install
yarn build          # dist/scripts/loopsie/loopsie.js
yarn install-mafia ~/KoLmafia  # symlink dist/scripts/loopsie into mafia
```

Pushes to `main` publish `dist` to the `release` branch, so mafia can `git checkout` the release branch once this is on GitHub.
