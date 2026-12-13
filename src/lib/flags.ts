import { myAscensions } from "kolmafia";
import { get, set } from "libram";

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
