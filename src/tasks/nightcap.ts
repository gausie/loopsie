import {
  hippyStoneBroken,
  itemAmount,
  myAdventures,
  myFamiliar,
  myHash,
  myInebriety,
  retrieveItem,
  runChoice,
  use,
  useFamiliar,
  visitUrl,
} from "kolmafia";
import { $familiar, $item, get, have, set } from "libram";

import { LoopsieTask } from "../engine";
import {
  cliExecuteThrow,
  isDone,
  markDone,
  overdrunk,
  stooperDrunk,
  stooperInebrietyLimit,
} from "../lib";
import { turnsSpent } from "../strategy";

const stooper = $familiar`Stooper`;
const yeti = $familiar`Cooler Yeti`;

export function stooperDistillate(): LoopsieTask {
  return {
    name: "Stooper",
    ready: () =>
      have(stooper) &&
      turnsSpent() &&
      myInebriety() === stooperInebrietyLimit() - 1 &&
      get("familiarSweat") > 130,
    completed: stooperDrunk,
    do: () => {
      useFamiliar(stooper);
      visitUrl(`inventory.php?action=distill&pwd=${myHash()}`, false, true);
      visitUrl("choice.php?pwd&whichchoice=1476&option=1", true, true);
    },
    limit: { tries: 1 },
    tracking: "Organs",
  };
}

export function vampOut(): LoopsieTask {
  return {
    name: "Vamp Out",
    completed: () => get("_interviewMasquerade"),
    choices: { 546: 13 },
    do: () => {
      visitUrl("town.php?action=vampout");
      runChoice(-1);
    },
    limit: { tries: 1 },
  };
}

/**
 * GausieBreakfast does the free scavenge and the recruits at login; this picks up the second
 * scavenge and the spar, which cost turns. Recruiting is deliberately left to breakfast: the cost
 * escalates tenfold each time and breakfast checks the page before paying.
 */
export function daycare(): LoopsieTask {
  const scavenged = () => get("_daycareGymScavenges") >= 2;
  return {
    name: "Daycare",
    // Can't scavenge without turns, and we don't want to wait forever for them
    ready: () => get("daycareOpen") && (scavenged() || myAdventures() > 0),
    completed: () => scavenged() && (get("_daycareFights") || !hippyStoneBroken()),
    do: () => {
      visitUrl("place.php?whichplace=town_wrong&action=townwrong_boxingdaycare");
      runChoice(3);
      // Capped in case the pref stops tracking; each scavenge costs turns
      for (let i = 0; i < 2 && !scavenged() && myAdventures() > 0; i++) runChoice(2);
      if (hippyStoneBroken() && !get("_daycareFights")) runChoice(4);
    },
    limit: { tries: 1 },
  };
}

export function dayShortener(): LoopsieTask {
  return {
    name: "Day Shortener",
    completed: () => isDone("Day Shortener", "day"),
    do: () => {
      if (retrieveItem($item`day shortener`)) use($item`day shortener`);
    },
    post: () => markDone("Day Shortener", "day"),
    limit: { tries: 1 },
  };
}

export function coolerYeti(): LoopsieTask {
  return {
    name: "Cooler Yeti",
    ready: () => have(yeti) && yeti.experience >= 400,
    completed: () => get("_coolerYetiAdventures"),
    do: () => {
      // Swapping off a stooper-drunk Stooper makes us overdrunk, so always swap back
      const familiar = myFamiliar();
      useFamiliar(yeti);
      try {
        visitUrl("main.php?talktoyeti=1", false);
        runChoice(2);
      } finally {
        useFamiliar(familiar);
      }
    },
    limit: { tries: 1 },
    tracking: "Organs",
  };
}

function consumeNightcap(name: string, extra: Partial<LoopsieTask> = {}): LoopsieTask {
  return {
    name,
    completed: () => isDone(name) || overdrunk(),
    // If garbo didn't melange, CONSUME certainly shouldn't for overdrunk turns
    prepare: () => set("spiceMelangeUsed", true),
    do: () => cliExecuteThrow("CONSUME NIGHTCAP"),
    post: () => markDone(name),
    limit: { tries: 1 },
    tracking: "Organs",
    ...extra,
  };
}

/** Before the second garbo pass when ascending; usually just fills the liver */
export const nightcapFill = (): LoopsieTask => consumeNightcap("Nightcap (fill)");

/** CONSUME will happily overdrink with turns left over, so this waits for garbo */
export const nightcap = (): LoopsieTask =>
  consumeNightcap("Nightcap", { ready: turnsSpent, blocking: true });

const maydayPackage = $item`MayDay™ supply package`;

export function mayday(): LoopsieTask {
  return {
    name: "MayDay",
    completed: () => !have(maydayPackage),
    do: () => use(maydayPackage, itemAmount(maydayPackage)),
    limit: { tries: 1 },
  };
}
