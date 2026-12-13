import { create, Item } from "kolmafia";
import { $skill, get, have } from "libram";

import { sellValues } from "../../apis";
import type { LoopsieTask } from "../../engine";

/** Clip art by recent sale price. GausieLogout took the second priciest rather than the first; kept as is */
export const clipArt = (): LoopsieTask => ({
  name: "Clip Art",
  ready: () => have($skill`Summon Clip Art`),
  completed: () => get("_clipartSummons") >= 3 || get("tomeSummons") >= 3,
  do: () => {
    const items = Array.from({ length: 60 }, (_, i) => Item.get(5224 + i));
    const price = sellValues(items);
    const clips = items
      .map((item) => ({ item, price: price(item) }))
      .sort((a, b) => b.price - a.price);
    while (get("_clipartSummons") < 3 && get("tomeSummons") < 3) create(1, clips[1].item);
  },
});
