import {
  historicalPrice,
  itemPockets,
  meatPockets,
  pickedPockets,
  pickPocket,
  pocketItems,
  pocketMeat,
  scrapPockets,
  toItem,
} from "kolmafia";
import { $item, get, have } from "libram";

import type { LoopsieTask } from "../../engine";

/** Cargo Cultist Shorts: empty whichever pocket is worth the most, at cached prices */
export const cargoPocket = (): LoopsieTask => ({
  name: "Cargo Pocket",
  ready: () => have($item`Cargo Cultist Shorts`),
  completed: () => get("_cargoPocketEmptied"),
  do: () => {
    const picked = pickedPockets();
    const items = itemPockets();
    const meat = meatPockets();
    const scrap = scrapPockets();
    const value = (pocket: number) => {
      if (pocket in picked) return 0;
      let total = pocket in scrap ? 200 : 0;
      if (pocket in items) {
        for (const [item, quantity] of Object.entries(pocketItems(pocket))) {
          total += historicalPrice(toItem(item)) * quantity;
        }
      }
      if (pocket in meat) {
        for (const amount of Object.keys(pocketMeat(pocket))) total += Number(amount);
      }
      return total;
    };

    let best = 0;
    let bestValue = 0;
    for (let pocket = 1; pocket <= 666; pocket++) {
      const v = value(pocket);
      if (v > bestValue) [best, bestValue] = [pocket, v];
    }
    if (best > 0) pickPocket(best);
  },
});
