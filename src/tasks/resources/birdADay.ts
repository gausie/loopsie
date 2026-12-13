import { numericModifier, use, useSkill } from "kolmafia";
import { $effect, $item, $skill, get, have, set } from "libram";

import type { LoopsieTask } from "../../engine";

export const birds = (): LoopsieTask => {
  const calendar = $item`Bird-a-Day calendar`;
  const seek = $skill`Seek out a Bird`;
  const favourite = $effect`Blessing of your favorite Bird`;
  const today = $effect`Blessing of the Bird`;
  return {
    name: "Birds",
    ready: () => have(calendar),
    // The blessing can wear off during garbo, and seeking again on a rerun gains nothing
    completed: () => have(today) || get("_birdsSoughtToday") > 0,
    do: () => {
      if (!get("_canSeekBirds")) use(calendar);
      if (get("_birdsSoughtToday") === 0) useSkill(seek);
      const item = (e: typeof today) => numericModifier(e, "Item Drop");
      const combat = (e: typeof today) => numericModifier(e, "Combat Rate");
      const better =
        (item(favourite) === 0 && combat(favourite) === 0 && item(today) > 0) ||
        (item(favourite) > 0 && item(today) > item(favourite)) ||
        (combat(favourite) < 0 && combat(today) < combat(favourite));
      // Choice 1399 decides whether today's bird becomes the favourite
      set("choiceAdventure1399", better ? 1 : 2);
      if (better) useSkill(seek, 7 - get("_birdsSoughtToday"));
    },
  };
};
