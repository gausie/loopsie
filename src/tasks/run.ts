import { myPath } from "kolmafia";
import { $path } from "libram";

import { args } from "../args";
import type { LoopsieTask } from "../engine";
import { ascendedToday, cliExecuteThrow, kingLiberated } from "../lib/game";
import { turnsSpent } from "../strategy";

import { nightcapped } from "./nightcap";

export function ascend(): LoopsieTask {
  return {
    name: "Jump the Gash",
    ready: () => turnsSpent() && nightcapped(),
    completed: ascendedToday,
    do: () => cliExecuteThrow(`phccs_gash ${args.gash}`),
    blocking: true,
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
