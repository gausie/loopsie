import {
  hippyStoneBroken,
  itemAmount,
  myAdventures,
  myInebriety,
  retrieveItem,
  runChoice,
  use,
  useFamiliar,
  visitUrl,
} from "kolmafia";
import { $familiar, $item, get, have, set, StillSuit } from "libram";

import { LoopsieTask } from "../engine";
import { isDone, overdrunk, stooper, stooperDrunk, stooperInebrietyLimit } from "../lib";
import { turnsSpent } from "../strategy";

import { once } from "./util";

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
      if (!StillSuit.drinkDistillate()) throw "Failed to drink stillsuit distillate";
    },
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
  };
}

/**
 * Aftercore Breakfast does the free scavenge and the recruits at login; this picks up the second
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
    do: () => {
      useFamiliar(yeti);
      visitUrl("main.php?talktoyeti=1", false);
      runChoice(2);
    },
    tracking: "Organs",
  };
}

function consumeNightcap(name: string, extra: Partial<LoopsieTask> = {}): LoopsieTask {
  return once(name, "CONSUME NIGHTCAP", "ascension", {
    completed: () => isDone(name) || overdrunk(),
    // If garbo didn't melange, CONSUME certainly shouldn't for overdrunk turns
    prepare: () => set("spiceMelangeUsed", true),
    tracking: "Organs",
    ...extra,
  });
}

/** Before the second garbo pass when ascending; usually just fills the liver */
export const nightcapFill = (): LoopsieTask => consumeNightcap("Nightcap (fill)");

export const nightcapped = (): boolean => isDone("Nightcap") || overdrunk();

/** CONSUME will happily overdrink with turns left over, so this waits for garbo */
export const nightcap = (): LoopsieTask =>
  consumeNightcap("Nightcap", { ready: turnsSpent, completed: nightcapped, blocking: true });

const maydayPackage = $item`MayDay™ supply package`;

export function mayday(): LoopsieTask {
  return {
    name: "MayDay",
    completed: () => !have(maydayPackage),
    do: () => use(maydayPackage, itemAmount(maydayPackage)),
  };
}
