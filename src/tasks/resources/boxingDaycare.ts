import { hippyStoneBroken, myAdventures, runChoice, visitUrl } from "kolmafia";
import { BoxingDaycare, get } from "libram";

import type { LoopsieTask } from "../../engine";

export const daycareRecruits = (): LoopsieTask => ({
  name: "Daycare Recruits",
  ready: BoxingDaycare.have,
  completed: () => get("_daycareGymScavenges") > 0 && get("_daycareRecruits") >= 3,
  do: () => {
    if (get("_daycareGymScavenges") === 0) BoxingDaycare.scavenge();
    // The fourth recruit costs 100k
    for (let i = get("_daycareRecruits"); i < 3; i++) BoxingDaycare.recruit();
  },
});

/**
 * Breakfast does the free scavenge and the recruits; this picks up the second scavenge and the
 * spar, which cost turns.
 */
export function daycare(): LoopsieTask {
  const scavenged = () => get("_daycareGymScavenges") >= 2;
  return {
    name: "Daycare",
    // Can't scavenge without turns, and we don't want to wait forever for them
    ready: () => get("daycareOpen") && (scavenged() || myAdventures() > 0),
    completed: () => scavenged() && (get("_daycareFights") || !hippyStoneBroken()),
    do: () => {
      // Capped in case the pref stops tracking; each scavenge costs turns
      for (let i = 0; i < 2 && !scavenged() && myAdventures() > 0; i++) BoxingDaycare.scavenge();
      if (hippyStoneBroken() && !get("_daycareFights")) {
        visitUrl("place.php?whichplace=town_wrong&action=townwrong_boxingdaycare");
        runChoice(3);
        runChoice(4);
      }
    },
  };
}
