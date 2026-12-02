import { myAdventures } from "kolmafia";

import { LoopsieTask } from "../engine";
import { cliExecuteThrow, isDone } from "../lib";
import { garboCommand, legSpent, spendingTask, strategy, turnsSpent } from "../strategy";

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

const spenderCommand = (): string => strategy().spender ?? garboCommand();

/** Garbo for the free fights and dailies, and the turns too unless there's a spender */
export const garbo = (): LoopsieTask =>
  spendTask("Garbo", garboCommand, () => spendingTask() === "Garbo");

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
