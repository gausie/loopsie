import { holiday, myAdventures } from "kolmafia";
import { get } from "libram";

import { args, ascending } from "./args";
import {
  ascendedToday,
  doneAdventuring,
  isDone,
  kingLiberated,
  overdrunk,
  stooperDrunk,
} from "./lib";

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

function pickStrategy(): Strategy {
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

// Polled constantly, and can't change mid-run: args are fixed and we never run across rollover
let cached: Strategy | undefined;
export const strategy = (): Strategy => (cached ??= pickStrategy());

export const turnsSpent = (): boolean => strategy().turnsSpent();

/** In aftercore with an ascension still to come today */
export const preAscension = (): boolean => ascending() && kingLiberated() && !ascendedToday();

/** In aftercore with nothing after this but rollover */
export const lastLeg = (): boolean => kingLiberated() && !preAscension();

export function garboCommand(): string {
  return ["garbo", strategy().spender ? "nobarf" : "", preAscension() ? "ascend" : "", args.garbo]
    .filter((s) => s.length > 0)
    .join(" ");
}

/** The task that spends the leg's turns: the spender if there is one, otherwise garbo itself */
export const spendingTask = (): string => (strategy().spender ? "Spend" : "Garbo");

/**
 * Whether the first turn-spending pass before ascending has finished. Can't be keyed off turns,
 * because drinking stillsuit distillate afterwards hands us more that belong to the second pass.
 */
function firstPassDone(): boolean {
  if (overdrunk() || isDone(spendingTask())) return true;
  // Garbo run by hand counts too
  return !strategy().spender && get("_garboCompleted", "") !== "";
}

/** This leg's turns have been spent, so it's safe to start winding down */
export function legSpent(): boolean {
  if (preAscension()) return firstPassDone();
  return turnsSpent() || stooperDrunk();
}
