import {
  canInteract,
  getInventory,
  hippyStoneBroken,
  historicalPrice,
  type Item,
  npcPrice,
  putCloset,
  retrieveItem,
  toItem,
  use,
} from "kolmafia";
import { $item, $items, $skill, ChateauMantegna, Clan, get, haveInCampground, maxBy } from "libram";

import type { LoopsieTask } from "../engine";
import { cliExecuteThrow, HOME_CLAN } from "../lib/game";
import { buyPrice } from "../lib/pricing";
import { rolloverRoom } from "../lib/rollover";

import { daily, once } from "./util";

export const pirateBellow = (): LoopsieTask => daily($skill`Pirate Bellow`, "_pirateBellowUsed");

export const selfEsteem = (): LoopsieTask =>
  daily($skill`Incredible Self-Esteem`, "_incredibleSelfEsteemCast", "Self-Esteem");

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
  price: () => buyPrice(item),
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
