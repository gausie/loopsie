import {
  availableAmount,
  buy,
  canInteract,
  cliExecute,
  closetAmount,
  displayAmount,
  equip,
  Familiar,
  familiarEquippedEquipment,
  inBadMoon,
  isUnrestricted,
  Item,
  itemAmount,
  mallPrice,
  myClass,
  myName,
  myPath,
  numericModifier,
  retrieveItem,
  runChoice,
  shopAmount,
  takeCloset,
  takeDisplay,
  takeShop,
  use,
  useSkill,
  visitUrl,
} from "kolmafia";
import {
  $class,
  $coinmaster,
  $effect,
  $familiar,
  $item,
  $items,
  $path,
  $skill,
  Clan,
  get,
  have,
  set,
} from "libram";

import { reportJickJar, verifiedPlayerIds } from "../apis";
import { LoopsieTask } from "../engine";

import { once } from "./util";

export const isMain = (): boolean => myName().toLowerCase() === "gausie";

/** The dev multi logs in to test things and wants nothing done for it */
export const wantsBreakfast = (): boolean => !myName().toLowerCase().startsWith("devster");

/** Mafia resets breakfastCompleted when the king is freed, so this runs again post-run */
export const mafiaBreakfast = (): LoopsieTask => ({
  name: "Breakfast",
  ready: wantsBreakfast,
  completed: () => get("breakfastCompleted"),
  do: () => cliExecute("breakfast"),
});

/** Just for fun: a fresh random capitalisation of my name each day */
export const randomCaps = (): LoopsieTask =>
  once(
    "Random Caps",
    () => {
      const name = myName()
        .split("")
        .map((l) => (Math.random() < 0.5 ? l.toUpperCase() : l.toLowerCase()))
        .join("");
      visitUrl(`account.php?pwd&action=Save+Changes&actions[]=changecap&changecap=${name}`);
    },
    "day",
  );

/** In run we want incompat, incompat, compat. Out of run we want profit */
export const fortuneTeller = (): LoopsieTask => ({
  name: "Fortune Teller",
  ready: () =>
    isUnrestricted($item`Clan Carnival Game`) && have($item`Clan VIP Lounge key`) && !inBadMoon(),
  completed: () => get("_clanFortuneConsultUses") >= 3,
  do: () => {
    const consult = canInteract() ? "pizza batman thick" : "fart fart thick";
    Clan.with("Bonus Adventures From Hell", () => {
      for (let i = 0; i < 10 && get("_clanFortuneConsultUses") < 3; i++) {
        cliExecute(`fortune ZLH ${consult}`);
        cliExecute("wait 1");
      }
    });
  },
});

/**
 * Switch on the next Conspiracy Island control panel protocol each day. Once the omegometer is
 * full, protocol 10 fires it.
 */
export const conspiracyPanel = (): LoopsieTask => ({
  name: "Control Panel",
  ready: () => get("spookyAirportAlways") || get("_spookyAirportToday"),
  completed: () => get("_controlPanelUsed"),
  do: () => {
    const activate = (protocol: number) => {
      visitUrl("place.php?whichplace=airport_spooky_bunker&action=si_controlpanel");
      runChoice(protocol);
    };
    const off = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((i) => !get(`controlPanel${i}`, false));
    if (off) activate(off);
    if (get("controlPanelOmega") >= 99) {
      activate(1);
      activate(10);
    }
  },
});

/** The Accordion Thief nemesis hands out a daily sack once the quest is done */
export const fishermansSacks = (): LoopsieTask =>
  once(
    "Fisherman's Sacks",
    () => {
      visitUrl("volcanoisland.php?pwd&action=npc");
      cliExecute("use * fisherman's sack");
    },
    "day",
    {
      ready: () => myClass() === $class`Accordion Thief` && get("questG04Nemesis") === "finished",
    },
  );

function descidItem(page: string, prize: string): Item {
  const descid = page.match(
    new RegExp(`${prize} Prize:</td><td><img class=hand onclick='descitem\\((\\d+)`),
  )?.[1];
  return Item.all().find((i) => i.descid === descid) ?? $item.none;
}

/** Spend a hundredth of the expected prize value on tickets, capped at 111 tickets */
export const raffle = (): LoopsieTask =>
  once(
    "Raffle",
    () => {
      if (!visitUrl("main.php").includes("desertbeach.png")) return;
      if (myPath() === $path`Zombie Slayer`) return;
      const page = visitUrl("raffle.php");
      const first = mallPrice(descidItem(page, "First"));
      const second = mallPrice(descidItem(page, "Second"));
      const budget = Math.min((first + second * 3) / 4 / 100, 1_110_000);
      const bought = Number(page.match(/You have purchased (\d+) tickets/)?.[1] ?? 0);
      const toBuy = Math.ceil(budget / 10_000) - bought;
      if (toBuy > 0) cliExecute(`raffle ${toBuy} ${canInteract() ? "inventory" : "storage"}`);
    },
    "day",
  );

export const backupCamera = (): LoopsieTask => ({
  name: "Backup Camera",
  ready: () => have($item`backup camera`),
  completed: () => get("backupCameraReverserEnabled"),
  do: () => cliExecute("backupcamera reverser on"),
});

export const universalSeasoning = (): LoopsieTask => {
  const seasoning = $item`Universal Seasoning`;
  const left = () => availableAmount(seasoning) - get("_universalSeasoningsUsed");
  return {
    name: "Universal Seasoning",
    completed: () => left() <= 0,
    do: () => use(seasoning, left()),
  };
};

export const rainDoh = (): LoopsieTask => ({
  name: "Rain-Doh",
  completed: () => !have($item`can of Rain-Doh`),
  do: () => use($item`can of Rain-Doh`),
});

/**
 * Familiar gear that ascending strips off. It can be in the closet (protection closets it at
 * bedtime), and equipping a familiar won't fetch it from there. Gear on another familiar is in
 * use, so it's left alone.
 */
export function familiarGear(): LoopsieTask[] {
  const gear: [Familiar, Item][] = [
    [$familiar`Shorter-Order Cook`, $item`blue plate`],
    [$familiar`Grey Goose`, $item`grey down vest`],
  ];
  return gear.map(([familiar, item]) => ({
    name: `${item}`,
    ready: () => have(familiar) && itemAmount(item) + closetAmount(item) > 0,
    completed: () => familiarEquippedEquipment(familiar) === item,
    do: () => {
      if (itemAmount(item) === 0) takeCloset(1, item);
      if (!equip(familiar, item)) throw `Couldn't put ${item} on ${familiar}`;
    },
  }));
}

function birdBuff(): void {
  const calendar = $item`Bird-a-Day calendar`;
  const seek = $skill`Seek out a Bird`;
  if (!have(calendar) || have($effect`Blessing of the Bird`)) return;
  if (!get("_canSeekBirds")) use(calendar);
  if (get("_birdsSoughtToday") === 0) useSkill(seek);

  const favourite = $effect`Blessing of your favorite Bird`;
  const today = $effect`Blessing of the Bird`;
  const item = (e: typeof today) => numericModifier(e, "Item Drop");
  const combat = (e: typeof today) => numericModifier(e, "Combat Rate");
  const better =
    (item(favourite) === 0 && combat(favourite) === 0 && item(today) > 0) ||
    (item(favourite) > 0 && item(today) > item(favourite)) ||
    (combat(favourite) < 0 && combat(today) < combat(favourite));
  // Choice 1399 decides whether today's bird becomes the favourite
  set("choiceAdventure1399", better ? 1 : 2);
  if (better) useSkill(seek, 7 - get("_birdsSoughtToday"));
}

/** Free scavenge and the recruits, stopping before they get expensive */
function daycare(): void {
  visitUrl("place.php?whichplace=town_wrong&action=townwrong_boxingdaycare");
  let page = runChoice(3);
  if (get("_daycareGymScavenges") === 0) page = runChoice(2);
  while (get("_daycareRecruits") < 3 && !page.includes("00,000")) page = runChoice(1);
}

function jickJar(): void {
  if (get("_jickJarAvailable") === "unknown") visitUrl("showplayer.php?who=1");
  if (get("_jickJarAvailable") !== "true" || get("_psychoJarFilled")) return;
  reportJickJar();
  visitUrl("showplayer.php?who=1&action=jung&whichperson=jick");
}

function printScreenButton(): void {
  if (get("_internetPrintScreenButtonBought")) return;
  const bacon = $item`BACON`;
  cliExecute("refresh shop");
  takeShop(Math.min(shopAmount(bacon), 111 - availableAmount(bacon)), bacon);
  retrieveItem(111, bacon);
  buy($coinmaster`Internet Meme Shop`, 1, $item`print screen button`);
}

function burningLeaves(): void {
  const leaves = () => itemAmount($item`inflammable leaf`);
  const lassos = 3 - get("_leafLassosCrafted");
  if (lassos > 0 && leaves() >= lassos * 69) cliExecute(`make ${lassos} lit leaf lasso`);
  if (!get("_leafDayShortenerCrafted") && leaves() >= 222) cliExecute("make day shortener");
}

/** Throw the day's freebies at random real people */
function freebies(): void {
  const ids = verifiedPlayerIds();
  if (ids.length === 0) return;
  const someone = () => ids[Math.floor(Math.random() * ids.length)];
  for (let i = 0; i < 10 && get("_perilsForeseen", 0) < 3; i++) {
    cliExecute(`throw peridot of peril at ${someone()}`);
  }
  for (let i = 0; i < 30 && !get("_crimboTraining"); i++) {
    cliExecute(`throw Crimbo training manual at ${someone()}`);
  }
}

/**
 * Everything that needs the mall or Hagnk's. Each step guards itself, so it's run as one task
 * once per ascension: the pre-ascension leg, and again after the king is freed.
 */
export const aftercoreBreakfast = (): LoopsieTask =>
  once(
    "Aftercore Breakfast",
    () => {
      // Some rewards go straight to Hagnk's (Bastille, for one)
      visitUrl("inventory.php?action=pullall&pwd");

      const safari = $skill`Experience Safari`;
      const safaris = Math.max(get("skillLevel180") - safari.timescast, 0);
      if (safaris > 0) useSkill(safari, safaris, "sweaty bill");

      if (get("daycareOpen")) daycare();

      while (get("_sourceTerminalExtrudes") < 3) {
        retrieveItem(10, $item`Source essence`);
        cliExecute("terminal extrude booze");
      }

      birdBuff();
      if (have($item`etched hourglass`) && !get("_etchedHourglassUsed"))
        use($item`etched hourglass`);
      if (have($item`SpinMaster™ lathe`) && !get("_spinmasterLatheVisited")) {
        use($item`SpinMaster™ lathe`);
      }
      cliExecute("pompeii min=yesterday");

      // Stocked for PvP and the bang potions auto-potion uses
      if (!get("_affirmationHateUsed")) {
        retrieveItem($item`Daily Affirmation: Keep Free Hate in your Heart`);
      }
      if (get("autoPotionID")) {
        for (let id = 819; id <= 827; id++) {
          if (!get(`lastBangPotion${id}`)) retrieveItem(Item.get(id));
        }
      }

      jickJar();

      // The old mall bot kept shelving these
      for (const item of $items`burnt snowpants, Carpathian longsword, fleshy lump, frigid derringer, haunted bindle, Liam's mail, Mr. Screege's spectacles, smoldering bagel punch, Spookyraven signet, standards and practices guide, tie-dyed fannypack, Unfortunato's foolscap`) {
        takeDisplay(displayAmount(item), item);
      }

      printScreenButton();

      if (have($item`creepy voodoo doll`) && !get("_creepyVoodooDollUsed")) {
        use($item`creepy voodoo doll`);
      }
      if (have($item`subscription cocoa dispenser`)) use($item`subscription cocoa dispenser`);
      if (have($skill`Feel Disappointed`)) useSkill($skill`Feel Disappointed`, 3);

      while (get("_chocolateCoveredPingPongBallsUsed") < 3) {
        retrieveItem($item`chocolate covered ping-pong ball`);
        use($item`chocolate covered ping-pong ball`);
      }
      if (!get("_milkOfMagnesiumUsed")) use($item`milk of magnesium`);

      burningLeaves();
      freebies();

      if (itemAmount($item`ten-leaf clover`) < 1) buy($item`ten-leaf clover`, 1);
    },
    "ascension",
    { ready: canInteract },
  );
