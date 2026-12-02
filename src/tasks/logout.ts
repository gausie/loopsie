import {
  availableAmount,
  canInteract,
  cliExecute,
  create,
  getInventory,
  hippyStoneBroken,
  historicalPrice,
  Item,
  itemAmount,
  itemPockets,
  mallPrice,
  meatPockets,
  pickedPockets,
  pickPocket,
  pocketItems,
  pocketMeat,
  putCloset,
  retrieveItem,
  scrapPockets,
  Skill,
  toItem,
  useSkill,
} from "kolmafia";
import { $item, $items, $skill, Clan, get, have } from "libram";

import { LoopsieTask } from "../engine";

import { once } from "./util";

const dailySkill = (name: string, skill: Skill, pref: string) =>
  ({
    name,
    ready: () => have(skill),
    completed: () => get(pref, false),
    do: () => useSkill(skill),
  }) satisfies LoopsieTask;

export const pirateBellow = (): LoopsieTask =>
  dailySkill("Pirate Bellow", $skill`Pirate Bellow`, "_pirateBellowUsed");

export const selfEsteem = (): LoopsieTask =>
  dailySkill("Self-Esteem", $skill`Incredible Self-Esteem`, "_incredibleSelfEsteemCast");

function pocketValue(pocket: number): number {
  if (pocket in pickedPockets()) return 0;
  let value = 0;
  if (pocket in itemPockets()) {
    for (const [item, quantity] of Object.entries(pocketItems(pocket))) {
      value += mallPrice(toItem(item)) * quantity;
    }
  }
  if (pocket in meatPockets()) {
    for (const meat of Object.keys(pocketMeat(pocket))) value += Number(meat);
  }
  if (pocket in scrapPockets()) value += 200;
  return value;
}

/** Cargo Cultist Shorts: empty whichever pocket is worth the most */
export const cargoPocket = (): LoopsieTask => ({
  name: "Cargo Pocket",
  ready: () => have($item`Cargo Cultist Shorts`),
  completed: () => get("_cargoPocketEmptied"),
  do: () => {
    let best = 0;
    let bestValue = 0;
    for (let pocket = 1; pocket <= 666; pocket++) {
      const value = pocketValue(pocket);
      if (value > bestValue) [best, bestValue] = [pocket, value];
    }
    if (best > 0) pickPocket(best);
  },
});

/** 20 a day until there's half a month's supply, then 3 to keep it topped up */
export const sausages = (): LoopsieTask =>
  once(
    "Sausages",
    () => {
      const sausage = $item`magical sausage`;
      const goal = availableAmount(sausage) < 23 * 15 ? 20 : 3;
      const count = Math.min(
        goal - get("_sausagesMade"),
        itemAmount($item`magical sausage casing`),
      );
      if (count > 0) cliExecute(`try; make ${count} magical sausage`);
    },
    "day",
    { ready: canInteract },
  );

/** Clip art by mall price. GausieLogout took the second priciest rather than the first; kept as is */
export const clipArt = (): LoopsieTask => ({
  name: "Clip Art",
  ready: () => have($skill`Summon Clip Art`),
  completed: () => get("_clipartSummons") >= 3 || get("tomeSummons") >= 3,
  do: () => {
    const clips: Item[] = [];
    for (let id = 5224; id <= 5283; id++) clips.push(Item.get(id));
    clips.sort((a, b) => mallPrice(b) - mallPrice(a));
    while (get("_clipartSummons") < 3 && get("tomeSummons") < 3) create(1, clips[1]);
  },
});

const notWorthGuarding = $items`tenderizing hammer, Dramatic™ range, Queue Du Coq cocktailcrafting kit, anti-anti-antidote`;
const alwaysGuard = $items`goth kid t-shirt, toast`;

/**
 * Closet anything a PvP win could steal that's worth 500 meat or more, plus anything we're
 * collecting. Thieves take a random stealable item, so the cheap stuff left behind is topped up to
 * 100 with hair spray to soak up the losses.
 */
function protect(): void {
  let cheap = 0;
  for (const [name, quantity] of Object.entries(getInventory())) {
    const item = toItem(name);
    const stealable = item === $item`Amulet of Yendor` || (item.tradeable && item.discardable);
    if (!stealable || notWorthGuarding.includes(item)) continue;
    if (historicalPrice(item) >= 500 || alwaysGuard.includes(item)) putCloset(quantity, item);
    else cheap += quantity;
  }
  retrieveItem(Math.max(0, 100 - cheap), $item`hair spray`);
}

export const protection = (): LoopsieTask =>
  once("Protection", protect, "day", { ready: () => hippyStoneBroken() && canInteract() });

export const swimSprints = (): LoopsieTask =>
  once("Swim Sprints", "swim sprints", "day", { ready: hippyStoneBroken });

/** Roll over in BAfH */
export const homeClan = (): LoopsieTask => ({
  name: "Home Clan",
  completed: () => Clan.get().name.toLowerCase() === "bonus adventures from hell",
  do: () => Clan.join("Bonus Adventures From Hell"),
});
