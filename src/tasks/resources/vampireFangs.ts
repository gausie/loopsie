import { runChoice, visitUrl } from "kolmafia";
import { $item, get, have } from "libram";

import type { LoopsieTask } from "../../engine";

const fangs = $item`plastic vampire fangs`;

export function vampOut(): LoopsieTask {
  return {
    name: "Vamp Out",
    ready: () => have(fangs),
    completed: () => get("_interviewMasquerade"),
    // The town link only shows while the fangs are on
    outfit: { equip: [fangs] },
    choices: { 546: 13 },
    do: () => {
      visitUrl("place.php?whichplace=town&action=town_vampout");
      runChoice(-1);
    },
  };
}
