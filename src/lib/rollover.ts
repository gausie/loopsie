import { myAdventures, numericModifier, rollover } from "kolmafia";
import { $item, clamp, have } from "libram";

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
