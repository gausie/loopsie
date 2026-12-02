import {
  closetAmount,
  haveDisplay,
  itemAmount,
  putDisplay,
  storageAmount,
  takeCloset,
  takeStorage,
  useSkill,
  visitUrl,
} from "kolmafia";
import { $item, $skill, AugustScepter, gameDay } from "libram";

import { args } from "../args";
import { LoopsieTask } from "../engine";

import { once } from "./util";

export const clearKmails = (): LoopsieTask => once("Clear Kmails", "clearkmails", "day");

/** One section per day from Dec 1st up to and including Crimbo */
function adventSeason(): boolean {
  const today = gameDay();
  return today.getMonth() === 11 && today.getDate() <= 25;
}

/** Only unopened sections are links, so opening all of them also catches up on missed days */
function openAdventSections(): void {
  const page = visitUrl("campground.php?action=advent");
  const days = (page.match(/whichadvent=\d+/g) ?? []).map((m) => m.split("=")[1]);
  for (const day of new Set(days)) {
    visitUrl(`campground.php?preaction=openadvent&whichadvent=${day}`);
  }
}

export const adventCalendar = (): LoopsieTask =>
  once("Advent Calendar", openAdventSections, "day", { ready: adventSeason });

const toast = $item`toast`;

/** Every toast belongs in the display case, where the museum leaderboard counts it */
export function displayToast(): LoopsieTask {
  return {
    name: "Display Toast",
    ready: haveDisplay,
    completed: () => closetAmount(toast) + storageAmount(toast) + itemAmount(toast) === 0,
    do: () => {
      takeCloset(closetAmount(toast), toast);
      takeStorage(storageAmount(toast), toast);
      putDisplay(itemAmount(toast), toast);
    },
  };
}

/** GausiePvP buys extra fights first if they're worth it, then hands over to pvp_mab */
export const pvp = (): LoopsieTask =>
  once("PvP", "GausiePvP.js", "ascension", { ready: () => args.pvp, tracking: "PvP" });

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

export const pullAll = (): LoopsieTask => once("Pull All", "pull all", "ascension");

export const logout = (): LoopsieTask => once("GausieLogout", "GausieLogout", "ascension");

export const nightwear = (): LoopsieTask => once("Nightwear", "nightwear", "ascension");
