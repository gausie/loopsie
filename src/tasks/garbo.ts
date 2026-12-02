import { myAdventures } from "kolmafia";

import { args } from "../args";
import { LoopsieTask } from "../engine";
import { cliExecuteThrow, isDone, markDone, overdrunk, stooperDrunk } from "../lib";
import { firstPassDone, strategy, turnsSpent } from "../strategy";

function garboCommand(ascend: boolean): string {
  return ["garbo", strategy().spender ? "nobarf" : "", ascend ? "ascend" : "", args.garbo]
    .filter((s) => s.length > 0)
    .join(" ");
}

/** Run the spender, and only call it done if it actually used the turns */
function spend(name: string): void {
  const { spender } = strategy();
  if (!spender) throw `No spender in ${strategy().name} mode`;
  cliExecuteThrow(spender);
  if (!turnsSpent()) throw `${spender} stopped with ${myAdventures()} turns left`;
  markDone(name);
}

/**
 * Garbo's first pass of the leg. Nobarf garbo finishes with turns left, so that's tracked with a
 * flag. Farm garbo is done once the turns are gone, or once Stooper's distillate has been drunk:
 * those turns roll over rather than going back to garbo.
 */
export function garbo(ascend: boolean): LoopsieTask {
  return {
    name: "Garbo",
    completed: () => {
      if (isDone("Garbo") || overdrunk()) return true;
      if (strategy().spender) return false;
      return ascend ? firstPassDone() : turnsSpent() || stooperDrunk();
    },
    do: () => cliExecuteThrow(garboCommand(ascend)),
    post: () => {
      if (strategy().spender) markDone("Garbo");
    },
    // Garbo sometimes exits cleanly with turns left (e.g. after a mid-run relog), so give it a
    // second go before giving up
    limit: { tries: 2 },
    tracking: "Garbo",
  };
}

export function spendTurns(ascend: boolean): LoopsieTask {
  return {
    name: "Spend",
    ready: () => !!strategy().spender && isDone("Garbo"),
    completed: () =>
      isDone("Spend") || overdrunk() || (!ascend && (turnsSpent() || stooperDrunk())),
    do: () => spend("Spend"),
    limit: { tries: 1 },
    tracking: "Spend",
  };
}

/** Spend the turns from distillate, extra time and the pre-ascension fill-up */
export function spendAgain(): LoopsieTask {
  return {
    name: "Spend (again)",
    ready: () => isDone("Nightcap (fill)"),
    completed: turnsSpent,
    do: () => (strategy().spender ? spend("Spend (again)") : cliExecuteThrow(garboCommand(true))),
    limit: { tries: 2 },
    tracking: "Spend",
  };
}
