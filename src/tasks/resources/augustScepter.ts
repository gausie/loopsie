import { useSkill } from "kolmafia";
import { $skill, AugustScepter } from "libram";

import type { LoopsieTask } from "../../engine";

const aug13 = $skill`Aug. 13th: Left/Off Hander's Day!`;

/** Offhand Remarkable doesn't survive ascending, so this only belongs in the last leg */
export function scepter(): LoopsieTask {
  return {
    name: "Scepter",
    ready: () => AugustScepter.canCast(13),
    completed: () => AugustScepter.getAugustCast(13),
    do: () => useSkill(aug13),
  };
}
