import { abort, Item, toItem } from "kolmafia";

/** A command and its arguments, leaving out any that are empty */
export const commandLine = (...parts: string[]): string =>
  parts.filter((s) => s.length > 0).join(" ");

/** Each letter upper or lower case at random */
export const randomCase = (s: string): string =>
  s
    .split("")
    .map((l) => (Math.random() < 0.5 ? l.toUpperCase() : l.toLowerCase()))
    .join("");

/** An item by name or id, aborting if mafia doesn't know it */
export function parseItem(nameOrId: string): Item {
  const item = /^\d+$/.test(nameOrId.trim()) ? Item.get(Number(nameOrId)) : toItem(nameOrId);
  if (item === Item.none) abort(`Unknown item: ${nameOrId}`);
  return item;
}
