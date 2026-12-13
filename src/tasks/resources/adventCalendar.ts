import { visitUrl } from "kolmafia";
import { gameDay } from "libram";

import type { LoopsieTask } from "../../engine";
import { once } from "../util";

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
