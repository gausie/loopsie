import { drink, inebrietyLimit, Item, mallPrice, myAdventures, myInebriety, use } from "kolmafia";
import { $item, get, getStep, have } from "libram";

import { args } from "../args";
import { LoopsieTask } from "../engine";
import { cliExecuteThrow, isDone } from "../lib";
import {
  garboCommand,
  legSpent,
  preAscension,
  spendingTask,
  strategy,
  turnsSpent,
} from "../strategy";

import { once } from "./util";

/**
 * Runs a turn-spending command. If it's meant to use up the turns it only counts as done once
 * they're gone. Garbo sometimes exits cleanly with turns left (e.g. after a mid-run relog), so
 * everything here gets a second go.
 */
function spendTask(name: string, command: () => string, spends: () => boolean): LoopsieTask {
  return once(
    name,
    () => {
      const cmd = command();
      cliExecuteThrow(cmd);
      if (spends() && !turnsSpent()) throw `${cmd} stopped with ${myAdventures()} turns left`;
    },
    "ascension",
    { completed: () => isDone(name) || legSpent(), limit: { tries: 2 }, tracking: name },
  );
}

const pilsner = $item`astral pilsner`;
const sixPack = $item`astral six-pack`;

/**
 * Turns garbo's nonOrganAdventures() will find before its PirateRealm check, mirroring its
 * price rules for the sources that matter. Chocolates and Ancestral Recall are left out, so this
 * can only undercount, which costs at most a pilsner garbo's diet would have drunk anyway.
 */
function garboFreeTurns(): number {
  if (/\bnodiet\b/.test(args.garbo)) return 0;
  const mpa = get("valueOfAdventure");
  let turns = 0;

  if (have($item`etched hourglass`) && !get("_etchedHourglassUsed")) turns += 5;
  if (!get("_essentialTofuUsed") && mallPrice($item`essential tofu`) <= 5 * mpa) turns += 5;
  if (preAscension() && !get("_borrowedTimeUsed") && mallPrice($item`borrowed time`) <= 20 * mpa) {
    turns += 20;
  }

  // Each use is worth less than the last, and garbo stops at the first one that isn't worth it
  const tiered = (gains: number[], used: number, item: Item) => {
    for (const gain of gains.slice(used)) {
      if (gain * mpa <= mallPrice(item)) break;
      turns += gain;
    }
  };
  tiered([5, 3, 1], get("_extraTimeUsed", 3), $item`extra time`);
  tiered([3, 2], get("_clocksUsed", 2), $item`clock`);

  return turns;
}

const targetingCockroaches = (): boolean =>
  /target\s*=\s*"?cockroach/i.test(args.garbo) ||
  (!/target\s*=/.test(args.garbo) && get("garbo_copyTarget") === "cockroach");

/**
 * Garbo won't start PirateRealm for its cockroach copies on 40 turns or fewer, which is where CS
 * often leaves us, and stops to ask whether to switch targets. Drink just enough pilsners to clear
 * it, counting what garbo will find on its own first.
 */
function topUpForPirateRealm(): void {
  if (!targetingCockroaches()) return;
  if (have($item`PirateRealm eyepatch`) || getStep("_questPirateRealm") > 4) return;

  const expected = garboFreeTurns();
  while (myAdventures() + expected <= 40 && myInebriety() < inebrietyLimit()) {
    if (!have(pilsner) && have(sixPack)) use(sixPack);
    if (!have(pilsner) || !drink(pilsner)) return;
  }
}

const spenderCommand = (): string => strategy().spender ?? garboCommand();

/** Garbo for the free fights and dailies, and the turns too unless there's a spender */
export const garbo = (): LoopsieTask => ({
  ...spendTask("Garbo", garboCommand, () => spendingTask() === "Garbo"),
  prepare: topUpForPirateRealm,
});

export const spend = (): LoopsieTask => ({
  ...spendTask("Spend", spenderCommand, () => true),
  ready: () => !!strategy().spender && isDone("Garbo"),
});

/** Spend the turns from distillate, extra time and the pre-ascension fill-up */
export const spendAgain = (): LoopsieTask => ({
  ...spendTask("Spend (again)", spenderCommand, () => true),
  ready: () => isDone("Nightcap (fill)"),
  completed: turnsSpent,
  tracking: "Spend",
});
