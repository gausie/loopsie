import { cliExecute, holiday, Item, myDaycount, myId } from "kolmafia";
import { get } from "libram";

export const isHalloween = (): boolean => holiday().split("/").includes("Halloween");

export function cliExecuteThrow(command: string): void {
  if (!cliExecute(command)) throw `Failed to execute: ${command}`;
}

/** Items with consecutive ids, for sets mafia has no other way to list */
export const itemRange = (first: number, count: number): Item[] =>
  Array.from({ length: count }, (_, i) => Item.get(first + i));

export const kingLiberated = (): boolean => get("kingLiberated");

export const HOME_CLAN = "Bonus Adventures From Hell";

/** Dev accounts have the lowest player ids and log in to test things, so leave them alone */
export const isDevster = (): boolean => Number(myId()) <= 30;

export function ascendedToday(): boolean {
  return myDaycount() === 1;
}
