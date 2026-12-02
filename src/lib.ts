import {
  cliExecute,
  inebrietyLimit,
  myAdventures,
  myAscensions,
  myDaycount,
  myFamiliar,
  myInebriety,
  myName,
  numericModifier,
  rollover,
} from "kolmafia";
import { $familiar, $item, clamp, get, have, set } from "libram";

export function cliExecuteThrow(command: string): void {
  if (!cliExecute(command)) throw `Failed to execute: ${command}`;
}

// Not toLocaleString: mafia's Rhino throws "illegal radix 0" on it
export function numberWithCommas(x: number): string {
  return Math.round(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// Flags live in one daily pref so they reset at rollover. Most are also keyed to the ascension
// number, because the pre-ascension and post-run legs each want to do things like PvP once.
const DONE_PREF = "_loopsieDone";

export type Scope = "day" | "ascension";

function doneKey(name: string, scope: Scope): string {
  return scope === "day" ? name : `${myAscensions()}:${name}`;
}

function doneList(): string[] {
  return get(DONE_PREF, "")
    .split(",")
    .filter((s) => s.length > 0);
}

export function isDone(name: string, scope: Scope = "ascension"): boolean {
  return doneList().includes(doneKey(name, scope));
}

export function markDone(name: string, scope: Scope = "ascension"): void {
  if (isDone(name, scope)) return;
  set(DONE_PREF, [...doneList(), doneKey(name, scope)].join(","));
}

export const kingLiberated = (): boolean => get("kingLiberated");

export const HOME_CLAN = "Bonus Adventures From Hell";

/** The character all the personal dailies are for; anyone else just gets mafia's breakfast */
export const isMain = (): boolean => myName().toLowerCase() === "gausie";

/** The dev multi logs in to test things and wants nothing done for it */
export const isDevMulti = (): boolean => myName().toLowerCase().startsWith("devster");

export function ascendedToday(): boolean {
  return myDaycount() === 1;
}

export const stooper = $familiar`Stooper`;

/** Liver limit, counting the extra point Stooper gives even if it is not currently out */
export function stooperInebrietyLimit(): number {
  return inebrietyLimit() + Number(have(stooper) && myFamiliar() !== stooper);
}

export function stooperDrunk(): boolean {
  return myInebriety() >= stooperInebrietyLimit();
}

/** Stooper is holding the last point of liver, so swapping it out would leave us overdrunk */
export function stooperHoldingLiver(): boolean {
  return have(stooper) && myInebriety() === stooperInebrietyLimit();
}

export function overdrunk(): boolean {
  return myInebriety() > stooperInebrietyLimit();
}

export function doneAdventuring(): boolean {
  return myAdventures() === 0 || overdrunk();
}

export function secondsUntilRollover(): number {
  return rollover() - Math.floor(Date.now() / 1000);
}

export function rolloverForecast(): { start: number; lost: number } {
  const base =
    myAdventures() +
    40 +
    numericModifier("Adventures") +
    clamp(2 * get("_resolutionAdv"), 0, 10) +
    get("_gibbererAdv") +
    get("_hareAdv");
  const capped = clamp(base, 0, 200);
  return {
    start:
      capped + (have($item`potato alarm clock`) ? 5 : 0) + (have($item`etched hourglass`) ? 5 : 0),
    lost: base - capped,
  };
}
