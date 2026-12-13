import { runChoice, visitUrl } from "kolmafia";
import { $familiar, get, have } from "libram";

import type { LoopsieTask } from "../../engine";

const yeti = $familiar`Cooler Yeti`;

export function coolerYeti(): LoopsieTask {
  return {
    name: "Cooler Yeti",
    ready: () => have(yeti) && yeti.experience >= 400,
    completed: () => get("_coolerYetiAdventures"),
    outfit: { familiar: yeti },
    do: () => {
      visitUrl("main.php?talktoyeti=1", false);
      runChoice(2);
    },
    tracking: "Organs",
  };
}
