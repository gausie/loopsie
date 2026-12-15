# loopsie

My full-day wrapper. It replaces typing

```
clearkmails; GausieLeaderboard toast; garbo ascend; nightcap ascend; garbo ascend; nightcap; phccsg; garbo; nightcap
```

and then fixing whatever went wrong.

Each task checks game state or prefs to decide if it's done. If something breaks, fix it and run `loopsie` again.

## Usage

```
loopsie                              # normal ascending day
loopsie path=none                    # stay in aftercore
loopsie quest=nightcap,bedtime       # run only these quests
loopsie list                         # show each task's status
loopsie leaderboard="toast"          # museum leaderboard around you for any item
loopsie garbo='target="sausage goblin"'
loopsie mode=crimbo crimbo="..."
loopsie completed="Nightcap/PvP"     # skip a task this run
loopsie abort="Ascend/Jump the Gash" # stop before a task
loopsie help
```

## Quests

| Quest     | When                      | Does                                                                              |
| --------- | ------------------------- | --------------------------------------------------------------------------------- |
| Breakfast | always                    | mafia `breakfast`                                                                 |
| Dailies   | always                    | free dailies                                                                      |
| Errands   | out of Ronin              | dailies that need the mall or Hagnk's                                             |
| Crimbo    | Dec 1st to 25th           | advent calendar                                                                   |
| Aftercore | king free                 | clearkmails, garbo, the mode's spender                                            |
| Run       | king not yet freed        | `phccs`                                                                           |
| Nightcap  | this leg's turns spent    | PvP, Stooper, Cooler Yeti, second spend, nightcap, spending stats before the gash |
| Bedtime   | last leg, nightcapped     | end-of-day dailies, display case toast, overnight setup, nightwear                |
| Ascend    | out of turns, nightcapped | `phccs_gash softcore class="Seal Clubber"`                                        |

loopsie always runs the first available task. If nothing is available it says what it's waiting on.

Dailies, errands, clearkmails and bedtime extras are optional. A failure there gets reported and the day carries on.

Anything that can't be read from game state sets a flag in `_loopsieDone` once it succeeds. Most flags are keyed to the ascension so each leg gets its own garbo, PvP and nightcap.

## Modes

`mode=farm` is the default and spends turns with garbo. On Halloween it switches to `garbo nobarf` then `freecandy`. `mode=crimbo` does the same with `crimbo`, and `crimbo=` passes it arguments. Before garbo it runs `crimbo free` once a day, so the free kills land in the labyrinth rather than in garbo's free fights. Loopsie adds `ascend` before the ascension, as it does for garbo:

```
loopsie mode=crimbo crimbo="shrub=true"
```

`garbo=` is added to the end of every garbo command loopsie runs, on both legs of the day. Loopsie adds `ascend` itself before the ascension, and `nobarf` in Halloween and crimbo modes. Use single quotes outside when the arguments contain double quotes:

```
loopsie garbo='target="sausage goblin"'   # runs garbo ascend target="sausage goblin", then garbo target="sausage goblin"
```

They combine, so in crimbo mode garbo's free fights can still have a target:

```
loopsie mode=crimbo crimbo="shrub=true" garbo='target="sausage goblin"'
```

## Mafia setup

```
set loginScript=loopsie quest=breakfast,dailies,errands
set kingLiberatedScript=
```

## Relay page

`relay_loopsie` shows today's profit and where the display case's toast sits on the [museum](https://museum.loathers.net) leaderboard.

## Other wrappers

- [halfloop](https://github.com/pstalcup/halfloop) by ReveRKiller (#892618)
- [candywrapper](https://github.com/Ignose/candywrapper) by Seraphiii (#1829137)
- [looper](https://github.com/MrFizzyBubbs/looper) by MrFizzyBubbs (#2460823)
- [allday](https://github.com/ajcoppa/allday) by zincaito (#2125208)
- [loop](https://github.com/Kasekopf/loop) by Kasekopf (#1210810)
- [dc6s](https://github.com/ktpolanski/dc6s) by DanceCommander6 (#1892258)
