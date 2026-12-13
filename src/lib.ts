import {
  abort,
  cliExecute,
  holiday,
  Item,
  inebrietyLimit,
  mallPrice,
  myAdventures,
  myAscensions,
  myDaycount,
  myFamiliar,
  myId,
  myInebriety,
  numericModifier,
  rollover,
  toItem,
} from "kolmafia";
import { $familiar, $item, clamp, get, have, SongBoom, set } from "libram";

/** What one costs in the mall. Nothing listed comes back as zero or less, which would look free */
export function buyPrice(item: Item): number {
  const listed = mallPrice(item);
  return listed > 0 ? listed : Infinity;
}

/** Meat a fight gets from SongBoom, if it's playing Total Eclipse or can still be switched to it */
export const songboomMeat = (): number =>
  SongBoom.have() &&
  (SongBoom.songChangesLeft() > 0 || SongBoom.song() === "Total Eclipse of Your Meat")
    ? 25
    : 0;

/** A turn of +1% Meat Drop, valued as garbo does at Barf Mountain so we agree with what it does */
export const meatDropValue = (): number => (250 + songboomMeat()) / 100;

/** A command and its arguments, leaving out any that are empty */
export const commandLine = (...parts: string[]): string =>
  parts.filter((s) => s.length > 0).join(" ");

export const isHalloween = (): boolean => holiday().split("/").includes("Halloween");

export function cliExecuteThrow(command: string): void {
  if (!cliExecute(command)) throw `Failed to execute: ${command}`;
}

// Not toLocaleString: mafia's Rhino throws "illegal radix 0" on it
export function numberWithCommas(x: number): string {
  return Math.round(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** With a + in front when it's positive, for showing a difference */
export const signedNumber = (x: number): string => `${x > 0 ? "+" : ""}${numberWithCommas(x)}`;

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Each letter upper or lower case at random */
export const randomCase = (s: string): string =>
  s
    .split("")
    .map((l) => (Math.random() < 0.5 ? l.toUpperCase() : l.toLowerCase()))
    .join("");

/** A pref holding JSON, or undefined if it's empty or doesn't parse */
export function getJson(pref: string): unknown {
  try {
    return JSON.parse(get(pref, ""));
  } catch {
    return undefined;
  }
}

/** An item by name or id, aborting if mafia doesn't know it */
export function parseItem(nameOrId: string): Item {
  const item = /^\d+$/.test(nameOrId.trim()) ? Item.get(Number(nameOrId)) : toItem(nameOrId);
  if (item === Item.none) abort(`Unknown item: ${nameOrId}`);
  return item;
}

/** Items with consecutive ids, for sets mafia has no other way to list */
export const itemRange = (first: number, count: number): Item[] =>
  Array.from({ length: count }, (_, i) => Item.get(first + i));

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

/** Dev accounts have the lowest player ids and log in to test things, so leave them alone */
export const isDevster = (): boolean => Number(myId()) <= 30;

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

const ROLLOVER_CAP = 200;

// Mafia's Adventures modifier already includes the base 40, familiar/resolution extras, and
// whatever is in the campground and the Chateau
const turnsAtRollover = (): number => myAdventures() + numericModifier("Adventures");

/** Turns we could still add before rollover without losing any to the cap */
export const rolloverRoom = (): number => Math.max(0, ROLLOVER_CAP - turnsAtRollover());

export function rolloverForecast(): { start: number; lost: number } {
  const base = turnsAtRollover();
  const capped = clamp(base, 0, ROLLOVER_CAP);
  return {
    start:
      capped + (have($item`potato alarm clock`) ? 5 : 0) + (have($item`etched hourglass`) ? 5 : 0),
    lost: base - capped,
  };
}
