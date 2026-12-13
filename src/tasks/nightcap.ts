import {
  hippyStoneBroken,
  itemAmount,
  myAdventures,
  myInebriety,
  retrieveItem,
  runChoice,
  use,
  visitUrl,
} from "kolmafia";
import {
  $familiar,
  $item,
  $skills,
  BloodCubicZirconia,
  BoxingDaycare,
  get,
  have,
  StillSuit,
  set,
} from "libram";

import type { LoopsieTask } from "../engine";
import { isDone, overdrunk, stooper, stooperDrunk, stooperInebrietyLimit } from "../lib";
import { turnsSpent } from "../strategy";

import { once } from "./util";

const yeti = $familiar`Cooler Yeti`;
const fangs = $item`plastic vampire fangs`;

export function stooperDistillate(): LoopsieTask {
  return {
    name: "Stooper",
    ready: () =>
      have(stooper) &&
      turnsSpent() &&
      myInebriety() === stooperInebrietyLimit() - 1 &&
      get("familiarSweat") > 130,
    completed: stooperDrunk,
    outfit: { familiar: stooper },
    do: () => {
      if (!StillSuit.drinkDistillate()) throw "Failed to drink stillsuit distillate";
    },
    tracking: "Organs",
  };
}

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

export const dayShortener = (): LoopsieTask =>
  once(
    "Day Shortener",
    () => {
      if (retrieveItem($item`day shortener`)) use($item`day shortener`);
    },
    "day",
  );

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

export const nightcapped = (): boolean => isDone("Nightcap") || overdrunk();

/** CONSUME will happily overdrink with turns left over, so this waits for garbo */
export const nightcap = (): LoopsieTask =>
  once("Nightcap", "CONSUME NIGHTCAP", "ascension", {
    ready: turnsSpent,
    completed: nightcapped,
    // If garbo didn't melange, CONSUME certainly shouldn't for overdrunk turns
    prepare: () => set("spiceMelangeUsed", true),
    blocking: true,
    tracking: "Organs",
  });

const maydayPackage = $item`MayDay™ supply package`;

export function mayday(): LoopsieTask {
  return {
    name: "MayDay",
    completed: () => !have(maydayPackage),
    do: () => use(maydayPackage, itemAmount(maydayPackage)),
  };
}

const bczItemSkills = $skills`BCZ: Prepare Spinal Tapas, BCZ: Craft a Pheromone Cocktail, BCZ: Create Blood Thinner`;

/** Ascending wipes our stats anyway, so turn whatever's left into items that survive the gash */
export const spendStatsWithBcz = (): LoopsieTask => ({
  name: "Spend Stats with BCZ",
  ready: BloodCubicZirconia.have,
  completed: () =>
    bczItemSkills.every((skill) => BloodCubicZirconia.availableCasts(skill, 0) === 0),
  do: () => {
    for (const skill of bczItemSkills) {
      if (
        BloodCubicZirconia.availableCasts(skill, 0) > 0 &&
        !BloodCubicZirconia.castDownTo(skill, 0)
      ) {
        throw `Couldn't cast ${skill}`;
      }
    }
  },
});
