import { myInebriety } from "kolmafia";
import { get, have, StillSuit } from "libram";

import type { LoopsieTask } from "../../engine";
import { stooper, stooperDrunk, stooperInebrietyLimit } from "../../lib/organs";
import { turnsSpent } from "../../strategy";

export function stooperDistillate(): LoopsieTask {
  return {
    name: "Stooper",
    ready: () =>
      have(stooper) &&
      turnsSpent() &&
      myInebriety() === stooperInebrietyLimit() - 1 &&
      get("familiarSweat") > 130,
    completed: stooperDrunk,
    outfit: { familiar: stooper },
    do: () => {
      if (!StillSuit.drinkDistillate()) throw "Failed to drink stillsuit distillate";
    },
    tracking: "Organs",
  };
}
