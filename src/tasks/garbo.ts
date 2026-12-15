import { drink, type Item, inebrietyLimit, myAdventures, myInebriety, use } from "kolmafia";
import { $item, get, getStep, have } from "libram";

import { args } from "../args";
import type { LoopsieTask } from "../engine";
import { isDone, markDone } from "../lib/flags";
import { cliExecuteThrow } from "../lib/game";
import { buyPrice } from "../lib/pricing";
import {
  garboCommand,
  legSpent,
  markFirstPassDone,
  preAscension,
  strategy,
  turnsSpent,
} from "../strategy";

import { once } from "./util";

/** Run a command, and if it's meant to use up the turns, fail when it hasn't */
function run(command: string, spends: boolean): void {
  cliExecuteThrow(command);
  if (spends && !turnsSpent()) throw `${command} stopped with ${myAdventures()} turns left`;
}

/**
 * The leg's turn spending, flagged once it succeeds. Garbo sometimes exits cleanly with turns
 * left (e.g. after a mid-run relog), so these get a second go.
 */
function spendTask(name: string, command: () => string, spends: boolean): LoopsieTask {
  return once(name, () => run(command(), spends), "ascension", {
    completed: () => isDone(name) || legSpent(),
    post: () => {
      markDone(name);
      if (spends) markFirstPassDone();
    },
    limit: { tries: 2 },
    tracking: name,
  });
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
  if (!get("_essentialTofuUsed") && buyPrice($item`essential tofu`) <= 5 * mpa) turns += 5;
  if (preAscension() && !get("_borrowedTimeUsed") && buyPrice($item`borrowed time`) <= 20 * mpa) {
    turns += 20;
  }

  // Each use is worth less than the last, and garbo stops at the first one that isn't worth it
  const tiered = (gains: number[], used: number, item: Item) => {
    for (const gain of gains.slice(used)) {
      if (gain * mpa <= buyPrice(item)) break;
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

const spenderCommand = (): string => strategy().spender?.() ?? garboCommand();

/** The mode's own use of the day's free fights, before garbo can have them */
export const beforeGarbo = (): LoopsieTask =>
  once("Before Garbo", () => cliExecuteThrow(strategy().beforeGarbo?.() ?? ""), "day", {
    ready: () => !!strategy().beforeGarbo,
    limit: { tries: 2 },
    tracking: "Spend",
  });

/** Garbo for the free fights and dailies, and the turns too unless there's a spender */
export const garbo = (): LoopsieTask => ({
  ...spendTask("Garbo", garboCommand, !strategy().spender),
  prepare: topUpForPirateRealm,
});

export const spend = (): LoopsieTask => ({
  ...spendTask("Spend", spenderCommand, true),
  ready: () => !!strategy().spender,
  after: ["Garbo"],
});

/**
 * Spend the turns that turn up after the first pass, like distillate and the Cooler Yeti. Sits in
 * the nightcap quest so it runs after those and before the nightcap.
 */
export const spendAgain = (): LoopsieTask => ({
  name: "Spend (again)",
  completed: turnsSpent,
  do: () => run(spenderCommand(), true),
  limit: { tries: 2 },
  tracking: "Spend",
});
