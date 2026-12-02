import { useSkill, visitUrl } from "kolmafia";
import { $skill, gameDay, get, have } from "libram";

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

export const displayToast = (): LoopsieTask =>
  once("Display Toast", "GausieLeaderboard toast", "day");

/** GausiePvP buys extra fights first if they're worth it, then hands over to pvp_mab */
export const pvp = (): LoopsieTask =>
  once("PvP", "GausiePvP.js", "ascension", { ready: () => args.pvp, tracking: "PvP" });

const aug13 = $skill`Aug. 13th: Left/Off Hander's Day!`;

/** Offhand Remarkable doesn't survive ascending, so this only belongs in the last leg */
export function scepter(): LoopsieTask {
  return {
    name: "Scepter",
    ready: () => have(aug13) && get("_augSkillsCast") < 5,
    completed: () => get("_aug13Cast"),
    do: () => useSkill(aug13),
    limit: { tries: 1 },
  };
}

export const pullAll = (): LoopsieTask => once("Pull All", "pull all", "ascension");

export const logout = (): LoopsieTask => once("GausieLogout", "GausieLogout", "ascension");

export const nightwear = (): LoopsieTask => once("Nightwear", "nightwear", "ascension");
