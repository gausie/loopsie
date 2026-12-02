import { holiday, myAdventures } from "kolmafia";
import { get } from "libram";

import { args } from "./args";
import { doneAdventuring, isDone, overdrunk } from "./lib";

/**
 * How the day's turns get spent. Farm is plain garbo. Otherwise garbo runs nobarf for the free
 * fights and dailies, and a spender script takes the turns.
 */
export type Strategy = {
  name: string;
  spender?: string;
  turnsSpent: () => boolean;
};

const isHalloween = (): boolean => holiday().split("/").includes("Halloween");

export function strategy(): Strategy {
  if (args.mode === "crimbo") {
    return { name: "crimbo", spender: `crimbo ${args.crimbo}`.trim(), turnsSpent: doneAdventuring };
  }
  if (isHalloween()) {
    // Trick-or-treating goes in blocks of five
    return {
      name: "halloween",
      spender: "freecandy",
      turnsSpent: () => myAdventures() < 5 || overdrunk(),
    };
  }
  return { name: "farm", turnsSpent: doneAdventuring };
}

export const turnsSpent = (): boolean => strategy().turnsSpent();

/**
 * Whether the first turn-spending pass before ascending has finished. Can't be keyed off turns,
 * because drinking stillsuit distillate afterwards hands us more that belong to the second pass.
 */
export function firstPassDone(): boolean {
  if (overdrunk()) return true;
  if (strategy().spender) return isDone("Spend");
  return isDone("Garbo") || get("_garboCompleted", "") !== "";
}
