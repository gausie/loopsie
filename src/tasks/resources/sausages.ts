import { availableAmount, canInteract, cliExecute, itemAmount } from "kolmafia";
import { $item, get } from "libram";

import type { LoopsieTask } from "../../engine";
import { once } from "../util";

/** 20 a day until there's half a month's supply, then 3 to keep it topped up */
export const sausages = (): LoopsieTask =>
  once(
    "Sausages",
    () => {
      const sausage = $item`magical sausage`;
      const goal = availableAmount(sausage) < 23 * 15 ? 20 : 3;
      const count = Math.min(
        goal - get("_sausagesMade"),
        itemAmount($item`magical sausage casing`),
      );
      if (count > 0) cliExecute(`try; make ${count} magical sausage`);
    },
    "day",
    { ready: canInteract },
  );
