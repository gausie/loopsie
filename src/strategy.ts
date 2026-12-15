import { type Effect, haveEffect, myAdventures } from "kolmafia";
import { get } from "libram";

import { args, ascending } from "./args";
import { isDone, markDone } from "./lib/flags";
import { ascendedToday, isHalloween, kingLiberated } from "./lib/game";
import { doneAdventuring, overdrunk, stooperDrunk } from "./lib/organs";
import { commandLine } from "./lib/strings";

/**
 * How the day's turns get spent. Farm is plain garbo. Otherwise garbo runs nobarf for the free
 * fights and dailies, and a spender script takes the turns.
 */
type Strategy = {
  name: string;
  /** Built when it runs, since whether an ascension is still to come changes during the day */
  spender?: () => string;
  /**
   * Runs before garbo, once a day. garbo nobarf still does its free fights, so anything that
   * wants the free kills has to have them first.
   */
  beforeGarbo?: () => string;
  turnsSpent: () => boolean;
};

function pickStrategy(): Strategy {
  if (args.mode === "crimbo") {
    return {
      name: "crimbo",
      spender: () => commandLine("crimbo", preAscension() ? "ascend" : "", args.crimbo),
      // Free kills in the labyrinth each get a zone drop roll; in garbo's free fights they don't
      beforeGarbo: () => commandLine("crimbo", "free", args.crimbo),
      turnsSpent: doneAdventuring,
    };
  }
  if (isHalloween()) {
    // Trick-or-treating goes in blocks of five
    return {
      name: "halloween",
      spender: () => "freecandy",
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

/**
 * Turns of an effect this leg can still use, after gaining some adventures. Effects are lost when
 * we ascend, so before the jump only this leg's turns count.
 */
export function usableTurns(effect: Effect, adventuresGained = 0): number {
  if (!preAscension()) return Infinity;
  return Math.max(0, myAdventures() + adventuresGained - haveEffect(effect));
}

export function garboCommand(): string {
  return commandLine(
    "garbo",
    strategy().spender ? "nobarf" : "",
    preAscension() ? "ascend" : "",
    args.garbo,
  );
}

const FIRST_PASS = "First Pass";

export const markFirstPassDone = (): void => markDone(FIRST_PASS);

/**
 * Whether the first turn-spending pass before ascending has finished. Can't be keyed off turns,
 * because drinking stillsuit distillate afterwards hands us more that belong to the second pass.
 */
function firstPassDone(): boolean {
  if (overdrunk() || isDone(FIRST_PASS)) return true;
  // Garbo run by hand counts too, unless it was told to leave the turns
  const garbo = get("_garboCompleted", "");
  return !strategy().spender && garbo !== "" && !/\bnobarf\b/.test(garbo);
}

/** This leg's turns have been spent, so it's safe to start winding down */
export function legSpent(): boolean {
  if (preAscension()) return firstPassDone();
  return turnsSpent() || stooperDrunk();
}
