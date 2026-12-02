import { hippyStoneBroken, myPath } from "kolmafia";
import { $path, get } from "libram";

import { args } from "../args";
import { LoopsieTask } from "../engine";
import { ascendedToday, cliExecuteThrow, isDone, kingLiberated } from "../lib";
import { turnsSpent } from "../strategy";

import { nightcapped } from "./nightcap";
import { once } from "./util";

export function ascend(): LoopsieTask {
  return {
    name: "Jump the Gash",
    ready: () => turnsSpent() && nightcapped(),
    completed: ascendedToday,
    do: () => cliExecuteThrow(`phccs_gash ${args.gash}`),
    blocking: true,
  };
}

/** postAscensionScript normally does this, but not if it was interrupted */
export function shatter(): LoopsieTask {
  return {
    name: "Shatter",
    ready: () => args.pvp,
    completed: hippyStoneBroken,
    do: () => cliExecuteThrow("shatter"),
  };
}

export function phccs(): LoopsieTask {
  return {
    name: "phccs",
    ready: () => myPath() === $path`Community Service`,
    completed: kingLiberated,
    do: () => cliExecuteThrow("phccs"),
    blocking: true,
    tracking: "Run",
  };
}

/**
 * kingLiberatedScript normally runs as phccs frees the king. Mafia resets breakfastCompleted at
 * that moment and the script ends with breakfast, so a false value means it didn't finish.
 */
export const kingFreed = (): LoopsieTask =>
  once(
    "King Freed",
    () => {
      const script = get("kingLiberatedScript");
      cliExecuteThrow(script ? `call ${script}` : "breakfast");
    },
    "ascension",
    { completed: () => get("breakfastCompleted") || isDone("King Freed") },
  );
