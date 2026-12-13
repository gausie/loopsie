import {
  closetAmount,
  haveDisplay,
  itemAmount,
  putDisplay,
  storageAmount,
  takeCloset,
  takeStorage,
} from "kolmafia";
import { $item } from "libram";

import type { LoopsieTask } from "../engine";

import { once } from "./util";

export const clearKmails = (): LoopsieTask => once("Clear Kmails", "clearkmails", "day");

const toast = $item`toast`;

/** Every toast belongs in the display case, where the museum leaderboard counts it */
export function displayToast(): LoopsieTask {
  return {
    name: "Display Toast",
    ready: haveDisplay,
    completed: () => closetAmount(toast) + storageAmount(toast) + itemAmount(toast) === 0,
    do: () => {
      takeCloset(closetAmount(toast), toast);
      takeStorage(storageAmount(toast), toast);
      putDisplay(itemAmount(toast), toast);
    },
  };
}

export const pullAll = (): LoopsieTask =>
  once("Pull All", "pull all", "ascension", { pullsStorage: true });

export const nightwear = (): LoopsieTask => once("Nightwear", "nightwear", "ascension");
