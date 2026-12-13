import { getWorkshed, use } from "kolmafia";
import { $effect, $item, AsdonMartin, get, have } from "libram";

import type { LoopsieTask } from "../../engine";

const asdon = $item`Asdon Martin keyfob (on ring)`;
const trainSet = $item`model train set`;

// The last leg plus the next morning's leg is about 1,290 turns, and nothing can top the drive up
// once the Asdon is gone
const OBSERVANT_TURNS = 1300;

/**
 * phccs installs the Asdon for free into the emptied workshed, which leaves the day's one swap
 * unused. Spending it on the train set gets it every fight of this leg and tomorrow's first,
 * while one long drive keeps Driving Observantly for both. Garbo runs the train set from there.
 */
export const trainSetForTheNight = (): LoopsieTask => ({
  name: "Train Set",
  ready: () => getWorkshed() === asdon && have(trainSet) && !get("_workshedItemUsed"),
  completed: () => getWorkshed() === trainSet,
  do: () => {
    if (!AsdonMartin.drive($effect`Driving Observantly`, OBSERVANT_TURNS)) {
      throw "Couldn't drive Observantly long enough";
    }
    use(trainSet);
  },
});
