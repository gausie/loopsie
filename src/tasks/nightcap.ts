import { itemAmount, retrieveItem, use } from "kolmafia";
import { $item, have, set } from "libram";

import type { LoopsieTask } from "../engine";
import { isDone } from "../lib/flags";
import { overdrunk } from "../lib/organs";
import { turnsSpent } from "../strategy";

import { once } from "./util";

export const dayShortener = (): LoopsieTask =>
  once(
    "Day Shortener",
    () => {
      if (retrieveItem($item`day shortener`)) use($item`day shortener`);
    },
    "day",
  );

export const nightcapped = (): boolean => isDone("Nightcap") || overdrunk();

/** CONSUME will happily overdrink with turns left over, so this waits for garbo */
export const nightcap = (): LoopsieTask =>
  once("Nightcap", "CONSUME NIGHTCAP", "ascension", {
    ready: turnsSpent,
    completed: nightcapped,
    // If garbo didn't melange, CONSUME certainly shouldn't for overdrunk turns
    prepare: () => set("spiceMelangeUsed", true),
    blocking: true,
    tracking: "Organs",
  });

const maydayPackage = $item`MayDay™ supply package`;

export function mayday(): LoopsieTask {
  return {
    name: "MayDay",
    completed: () => !have(maydayPackage),
    do: () => use(maydayPackage, itemAmount(maydayPackage)),
  };
}
