import { get } from "libram";

/** A pref holding JSON, or undefined if it's empty or doesn't parse */
export function getJson(pref: string): unknown {
  try {
    return JSON.parse(get(pref, ""));
  } catch {
    return undefined;
  }
}
