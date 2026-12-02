import { hippyStoneBroken, myPath } from "kolmafia";
import { $path, get } from "libram";

import { args } from "../args";
import { LoopsieTask } from "../engine";
import { ascendedToday, cliExecuteThrow, isDone, markDone, overdrunk } from "../lib";
import { turnsSpent } from "../strategy";

export function ascend(): LoopsieTask {
  return {
    name: "Jump the Gash",
    ready: () => turnsSpent() && (isDone("Nightcap") || overdrunk()),
    completed: ascendedToday,
    do: () => cliExecuteThrow(`phccs_gash ${args.gash}`),
    limit: { tries: 1 },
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
    limit: { tries: 1 },
  };
}

export function phccs(): LoopsieTask {
  return {
    name: "phccs",
    ready: () => myPath() === $path`Community Service`,
    completed: () => get("kingLiberated"),
    do: () => cliExecuteThrow("phccs"),
    limit: { tries: 1 },
    blocking: true,
    tracking: "Run",
  };
}

/**
 * kingLiberatedScript normally runs as phccs frees the king. Mafia resets breakfastCompleted at
 * that moment and the script ends with breakfast, so a false value means it didn't finish.
 */
export function kingFreed(): LoopsieTask {
  return {
    name: "King Freed",
    completed: () => get("breakfastCompleted") || isDone("King Freed"),
    do: () => {
      const script = get("kingLiberatedScript");
      cliExecuteThrow(script ? `call ${script}` : "breakfast");
    },
    post: () => markDone("King Freed"),
    limit: { tries: 1 },
  };
}
