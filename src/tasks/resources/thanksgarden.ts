import { myGardenType, retrieveItem, use } from "kolmafia";
import { $item, have } from "libram";

import { sellValues } from "../../apis";
import type { LoopsieTask } from "../../engine";
import { buyPrice } from "../../lib/pricing";

const thanksgardenSeeds = $item`packet of thanksgarden seeds`;
const grassSeeds = $item`packet of tall grass seeds`;
const fertilizer = $item`Poké-Gro fertilizer`;
const cornucopia = $item`cornucopia`;

/**
 * Overnight the thanksgarden grows one cornucopia, which tomorrow's garbo harvests. Fertilising
 * tall grass first and then switching primes it for three, which is worth it while the two extra
 * cornucopias sell for more than the fertilizer costs. phccs plants its own garden before the gash.
 */
export const thanksgarden = (): LoopsieTask => ({
  name: "Thanksgarden",
  ready: () => have(thanksgardenSeeds),
  completed: () => myGardenType() === "thanksgarden",
  do: () => {
    const primeable = myGardenType() === "grass" || have(grassSeeds);
    const cornucopiaSells = sellValues([cornucopia])(cornucopia);
    if (primeable && 2 * cornucopiaSells > buyPrice(fertilizer)) {
      if (myGardenType() !== "grass") use(grassSeeds);
      if (!retrieveItem(fertilizer) || !use(fertilizer)) throw "Couldn't fertilise the grass";
    }
    use(thanksgardenSeeds);
  },
});
