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
  myGardenType,
  npcPrice,
  pickedPockets,
  pickPocket,
  pocketItems,
  pocketMeat,
  putCloset,
  retrieveItem,
  scrapPockets,
  toItem,
  use,
} from "kolmafia";
import {
  $item,
  $items,
  $skill,
  ChateauMantegna,
  Clan,
  get,
  have,
  haveInCampground,
  maxBy,
} from "libram";

import { pricegunValues } from "../apis";
import type { LoopsieTask } from "../engine";
import { cliExecuteThrow, HOME_CLAN, rolloverRoom } from "../lib";

import { daily, once } from "./util";

export const pirateBellow = (): LoopsieTask => daily($skill`Pirate Bellow`, "_pirateBellowUsed");

export const selfEsteem = (): LoopsieTask =>
  daily($skill`Incredible Self-Esteem`, "_incredibleSelfEsteemCast", "Self-Esteem");

/** Cargo Cultist Shorts: empty whichever pocket is worth the most, at cached prices */
export const cargoPocket = (): LoopsieTask => ({
  name: "Cargo Pocket",
  ready: () => have($item`Cargo Cultist Shorts`),
  completed: () => get("_cargoPocketEmptied"),
  do: () => {
    const picked = pickedPockets();
    const items = itemPockets();
    const meat = meatPockets();
    const scrap = scrapPockets();
    const value = (pocket: number) => {
      if (pocket in picked) return 0;
      let total = pocket in scrap ? 200 : 0;
      if (pocket in items) {
        for (const [item, quantity] of Object.entries(pocketItems(pocket))) {
          total += historicalPrice(toItem(item)) * quantity;
        }
      }
      if (pocket in meat) {
        for (const amount of Object.keys(pocketMeat(pocket))) total += Number(amount);
      }
      return total;
    };

    let best = 0;
    let bestValue = 0;
    for (let pocket = 1; pocket <= 666; pocket++) {
      const v = value(pocket);
      if (v > bestValue) [best, bestValue] = [pocket, v];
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

/** Clip art by recent sale price. GausieLogout took the second priciest rather than the first; kept as is */
export const clipArt = (): LoopsieTask => ({
  name: "Clip Art",
  ready: () => have($skill`Summon Clip Art`),
  completed: () => get("_clipartSummons") >= 3 || get("tomeSummons") >= 3,
  do: () => {
    const items = Array.from({ length: 60 }, (_, i) => Item.get(5224 + i));
    const prices = pricegunValues(items);
    const clips = items
      .map((item) => ({ item, price: prices.get(item.id) ?? 0 }))
      .sort((a, b) => b.price - a.price);
    while (get("_clipartSummons") < 3 && get("tomeSummons") < 3) create(1, clips[1].item);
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

export const homeClan = (): LoopsieTask => ({
  name: "Home Clan",
  completed: () => Clan.get().name.toLowerCase() === HOME_CLAN.toLowerCase(),
  do: () => Clan.join(HOME_CLAN),
});

type RolloverBoost = { name: string; turns: number; price: () => number; install: () => boolean };

/** Boosts that share a slot, so at most one of them can be in */
type RolloverSlot = { available: () => boolean; filled: () => boolean; boosts: RolloverBoost[] };

const maid = (item: Item, turns: number): RolloverBoost => ({
  name: `${item}`,
  turns,
  price: () => mallPrice(item),
  install: () => retrieveItem(item) && use(item) && haveInCampground(item),
});

const maidTurns = new Map([
  [$item`clockwork maid`, 8],
  [$item`Meat maid`, 4],
  [$item`Meat Butler`, 4],
]);

// The skylight is far cheaper per turn, so it goes first and the maid covers what's left
const rolloverSlots: RolloverSlot[] = [
  {
    available: ChateauMantegna.have,
    filled: () => ChateauMantegna.getCeiling() === "artificial skylight",
    boosts: [
      {
        name: "artificial skylight",
        turns: 3,
        price: () => npcPrice($item`artificial skylight`),
        install: () => ChateauMantegna.changeCeiling("artificial skylight"),
      },
    ],
  },
  {
    available: () => true,
    filled: () => [...maidTurns.keys()].some(haveInCampground),
    boosts: [...maidTurns].map(([item, turns]) => maid(item, turns)),
  },
];

const profit = (boost: RolloverBoost, room: number): number =>
  Math.min(boost.turns, room) * get("valueOfAdventure") - boost.price();

/**
 * These are all lost to the next ascension, so they only pay for the gap nightwear's gear
 * couldn't close. Nightwear runs again after, so it can trade Adventures gear it no longer needs
 * for fites.
 */
function topUpRollover(): void {
  let added = false;
  for (const slot of rolloverSlots) {
    const room = rolloverRoom();
    if (room === 0) break;
    if (!slot.available() || slot.filled()) continue;
    const best = maxBy(slot.boosts, (boost) => profit(boost, room));
    if (profit(best, room) <= 0) continue;
    if (!best.install()) throw `Couldn't install the ${best.name}`;
    added = true;
  }
  if (added) cliExecuteThrow("nightwear");
}

export const rolloverTopUp = (): LoopsieTask => once("Rollover Top-up", topUpRollover, "ascension");

const thanksgardenSeeds = $item`packet of thanksgarden seeds`;
const grassSeeds = $item`packet of tall grass seeds`;
const fertilizer = $item`Poké-Gro fertilizer`;
const cornucopia = $item`cornucopia`;

/**
 * Overnight the thanksgarden grows one cornucopia, which tomorrow's garbo harvests. Fertilising
 * tall grass first and then switching primes it for three, which is worth it while the two extra
 * cornucopias sell for more than the fertilizer costs. phccs plants its own garden before the gash.
 */
export const thanksgarden = (): LoopsieTask => ({
  name: "Thanksgarden",
  ready: () => have(thanksgardenSeeds),
  completed: () => myGardenType() === "thanksgarden",
  do: () => {
    const primeable = myGardenType() === "grass" || have(grassSeeds);
    const cornucopiaSells = pricegunValues([cornucopia]).get(cornucopia.id) ?? 0;
    if (primeable && 2 * cornucopiaSells > mallPrice(fertilizer)) {
      if (myGardenType() !== "grass") use(grassSeeds);
      if (!retrieveItem(fertilizer) || !use(fertilizer)) throw "Couldn't fertilise the grass";
    }
    use(thanksgardenSeeds);
  },
});
