import { cliExecute, itemAmount } from "kolmafia";
import { $item, get } from "libram";

import type { LoopsieTask } from "../../engine";

const leaves = () => itemAmount($item`inflammable leaf`);

export function burningLeaves(): LoopsieTask[] {
  return [
    {
      name: "Leaf Lassos",
      ready: () => leaves() >= (3 - get("_leafLassosCrafted")) * 69,
      completed: () => get("_leafLassosCrafted") >= 3,
      do: () => cliExecute(`make ${3 - get("_leafLassosCrafted")} lit leaf lasso`),
    },
    {
      name: "Leaf Day Shortener",
      ready: () => leaves() >= 222,
      completed: () => get("_leafDayShortenerCrafted"),
      do: () => cliExecute("make day shortener"),
    },
  ];
}
