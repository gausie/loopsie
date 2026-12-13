import {
  availableAmount,
  buy,
  canInteract,
  cliExecute,
  closetAmount,
  displayAmount,
  equip,
  type Familiar,
  familiarEquippedEquipment,
  hippyStoneBroken,
  Item,
  inBadMoon,
  isUnrestricted,
  itemAmount,
  myClass,
  myName,
  numericModifier,
  retrieveItem,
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
  $skill,
  BoxingDaycare,
  Clan,
  ConspiracyIsland,
  get,
  have,
  JungMan,
  Raffle,
  SourceTerminal,
  set,
} from "libram";

import { pricegunValues, reportJickJar, verifiedPlayerIds } from "../apis";
import type { LoopsieTask } from "../engine";
import { HOME_CLAN, isDone, kingLiberated } from "../lib";

import { daily, once } from "./util";

// Mafia never sets breakfastCompleted in-run, and resets it when the king is freed
const breakfastedInRun = (): boolean => !kingLiberated() && isDone("Breakfast");

export const mafiaBreakfast = (): LoopsieTask =>
  once("Breakfast", () => cliExecute("breakfast"), "ascension", {
    completed: () => get("breakfastCompleted") || breakfastedInRun(),
  });

/** Just for fun: a fresh random capitalisation of my name each day */
const randomCaps = (): LoopsieTask =>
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
const fortuneTeller = (): LoopsieTask => ({
  name: "Fortune Teller",
  ready: () =>
    isUnrestricted($item`Clan Carnival Game`) && have($item`Clan VIP Lounge key`) && !inBadMoon(),
  completed: () => get("_clanFortuneConsultUses") >= 3,
  do: () => {
    const consult = canInteract() ? "pizza batman thick" : "fart fart thick";
    Clan.with(HOME_CLAN, () => {
      for (let i = 0; i < 10 && get("_clanFortuneConsultUses") < 3; i++) {
        cliExecute(`fortune ZLH ${consult}`);
        cliExecute("wait 1");
      }
    });
  },
});

const conspiracyPanel = (): LoopsieTask => ({
  name: "Control Panel",
  ready: () => get("spookyAirportAlways") || get("_spookyAirportToday"),
  completed: () => get("_controlPanelUsed"),
  do: () => ConspiracyIsland.activateOmega(),
});

/** The Accordion Thief nemesis hands out a daily sack once the quest is done */
const fishermansSacks = (): LoopsieTask =>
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

/** Spend a hundredth of the expected prize value on tickets, capped at 111 tickets */
const raffle = (): LoopsieTask =>
  once(
    "Raffle",
    () => {
      if (!Raffle.accessible()) return;
      const [first, second] = Raffle.getRafflePrizes();
      const sells = pricegunValues([first, second]);
      const value = (prize: Item) => sells.get(prize.id) ?? 0;
      const budget = Math.min((value(first) + value(second) * 3) / 4 / 100, 1_110_000);
      const tickets = Math.ceil(budget / 10_000);
      if (tickets > Raffle.currentTickets()) Raffle.buyTicketsUpTo(tickets);
    },
    "day",
  );

const backupCamera = (): LoopsieTask => ({
  name: "Backup Camera",
  ready: () => have($item`backup camera`),
  completed: () => get("backupCameraReverserEnabled"),
  do: () => cliExecute("backupcamera reverser on"),
});

const universalSeasoning = (): LoopsieTask => {
  const seasoning = $item`Universal Seasoning`;
  const left = () => availableAmount(seasoning) - get("_universalSeasoningsUsed");
  return {
    name: "Universal Seasoning",
    completed: () => left() <= 0,
    do: () => use(seasoning, left()),
  };
};

const rainDoh = (): LoopsieTask => ({
  name: "Rain-Doh",
  completed: () => !have($item`can of Rain-Doh`),
  do: () => use($item`can of Rain-Doh`),
});

/**
 * Familiar gear that ascending strips off. It can be in the closet (protection closets it at
 * bedtime), and equipping a familiar won't fetch it from there. Gear on another familiar is in
 * use, so it's left alone.
 */
function familiarGear(): LoopsieTask[] {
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

/** Every day, in run or out */
export function dailies(): LoopsieTask[] {
  return [
    randomCaps(),
    rainDoh(),
    ...familiarGear(),
    fortuneTeller(),
    conspiracyPanel(),
    fishermansSacks(),
    raffle(),
    backupCamera(),
    universalSeasoning(),
  ];
}

const birds = (): LoopsieTask => {
  const calendar = $item`Bird-a-Day calendar`;
  const seek = $skill`Seek out a Bird`;
  const favourite = $effect`Blessing of your favorite Bird`;
  const today = $effect`Blessing of the Bird`;
  return {
    name: "Birds",
    ready: () => have(calendar),
    // The blessing can wear off during garbo, and seeking again on a rerun gains nothing
    completed: () => have(today) || get("_birdsSoughtToday") > 0,
    do: () => {
      if (!get("_canSeekBirds")) use(calendar);
      if (get("_birdsSoughtToday") === 0) useSkill(seek);
      const item = (e: typeof today) => numericModifier(e, "Item Drop");
      const combat = (e: typeof today) => numericModifier(e, "Combat Rate");
      const better =
        (item(favourite) === 0 && combat(favourite) === 0 && item(today) > 0) ||
        (item(favourite) > 0 && item(today) > item(favourite)) ||
        (combat(favourite) < 0 && combat(today) < combat(favourite));
      // Choice 1399 decides whether today's bird becomes the favourite
      set("choiceAdventure1399", better ? 1 : 2);
      if (better) useSkill(seek, 7 - get("_birdsSoughtToday"));
    },
  };
};

const bangPotions = Array.from({ length: 9 }, (_, i) => Item.get(819 + i));

const mallBotLeftovers = $items`burnt snowpants, Carpathian longsword, fleshy lump, frigid derringer, haunted bindle, Liam's mail, Mr. Screege's spectacles, smoldering bagel punch, Spookyraven signet, standards and practices guide, tie-dyed fannypack, Unfortunato's foolscap`;

let verified: number[] | undefined;
/** A random real person to throw a freebie at */
function someone(): number {
  verified ??= verifiedPlayerIds();
  if (verified.length === 0) throw "No verified players to pick from";
  return verified[Math.floor(Math.random() * verified.length)];
}

/** The dailies that need the mall or Hagnk's, so they wait for aftercore */
export function errands(): LoopsieTask[] {
  const safari = $skill`Experience Safari`;
  const safarisLeft = () => get("skillLevel180") - safari.timescast;
  const leaves = () => itemAmount($item`inflammable leaf`);

  return [
    // Some rewards go straight to Hagnk's (Bastille, for one)
    once("Empty Hagnk's", () => visitUrl("inventory.php?action=pullall&pwd"), "ascension", {
      pullsStorage: true,
    }),
    {
      name: "Experience Safari",
      completed: () => safarisLeft() <= 0,
      do: () => useSkill(safari, safarisLeft(), "sweaty bill"),
    },
    {
      name: "Daycare Recruits",
      ready: BoxingDaycare.have,
      completed: () => get("_daycareGymScavenges") > 0 && get("_daycareRecruits") >= 3,
      do: () => {
        if (get("_daycareGymScavenges") === 0) BoxingDaycare.scavenge();
        // The fourth recruit costs 100k
        for (let i = get("_daycareRecruits"); i < 3; i++) BoxingDaycare.recruit();
      },
    },
    {
      name: "Extrude",
      ready: SourceTerminal.have,
      completed: () => get("_sourceTerminalExtrudes") >= 3,
      do: () => {
        retrieveItem(10, $item`Source essence`);
        if (!SourceTerminal.extrude($item`hacked gibson`)) throw "Couldn't extrude";
      },
      limit: { tries: 3 },
    },
    birds(),
    daily($item`etched hourglass`, "_etchedHourglassUsed"),
    daily($item`SpinMaster™ lathe`, "_spinmasterLatheVisited"),
    daily($item`creepy voodoo doll`, "_creepyVoodooDollUsed"),
    daily($item`subscription cocoa dispenser`, "_cocoaDispenserUsed"),
    once("Pompeii", "pompeii min=yesterday", "day"),
    {
      name: "Hate Affirmation",
      ready: hippyStoneBroken,
      completed: () =>
        get("_affirmationHateUsed") || have($item`Daily Affirmation: Keep Free Hate in your Heart`),
      do: () => retrieveItem($item`Daily Affirmation: Keep Free Hate in your Heart`),
    },
    {
      // Auto-potion needs one of each to identify them
      name: "Bang Potions",
      ready: () => get("autoPotionID"),
      completed: () => bangPotions.every((p) => get(`lastBangPotion${p.id}`) || have(p)),
      do: () => {
        for (const p of bangPotions) if (!get(`lastBangPotion${p.id}`)) retrieveItem(p);
      },
    },
    {
      name: "Jick Jar",
      ready: JungMan.canJickJar,
      completed: () => get("_psychoJarFilled"),
      do: () => {
        reportJickJar();
        JungMan.makeJar(JungMan.Jar.JICK);
      },
    },
    {
      name: "Mall Bot Leftovers",
      completed: () => mallBotLeftovers.every((i) => displayAmount(i) === 0),
      do: () =>
        mallBotLeftovers.forEach((i) => {
          takeDisplay(displayAmount(i), i);
        }),
    },
    {
      name: "Print Screen Button",
      completed: () => get("_internetPrintScreenButtonBought"),
      do: () => {
        const bacon = $item`BACON`;
        cliExecute("refresh shop");
        takeShop(Math.min(shopAmount(bacon), 111 - availableAmount(bacon)), bacon);
        retrieveItem(111, bacon);
        buy($coinmaster`Internet Meme Shop`, 1, $item`print screen button`);
      },
    },
    {
      name: "Feel Disappointed",
      ready: () => have($skill`Feel Disappointed`),
      completed: () => get("_feelDisappointedUsed") >= 3,
      do: () => useSkill($skill`Feel Disappointed`, 3 - get("_feelDisappointedUsed")),
    },
    {
      name: "Ping-Pong",
      completed: () => get("_chocolateCoveredPingPongBallsUsed") >= 3,
      do: () => {
        retrieveItem($item`chocolate covered ping-pong ball`);
        use($item`chocolate covered ping-pong ball`);
      },
      limit: { tries: 3 },
    },
    {
      name: "Milk of Magnesium",
      completed: () => get("_milkOfMagnesiumUsed"),
      do: () => use($item`milk of magnesium`),
    },
    {
      name: "Leaf Lassos",
      ready: () => leaves() >= (3 - get("_leafLassosCrafted")) * 69,
      completed: () => get("_leafLassosCrafted") >= 3,
      do: () => cliExecute(`make ${3 - get("_leafLassosCrafted")} lit leaf lasso`),
    },
    {
      name: "Leaf Day Shortener",
      ready: () => leaves() >= 222,
      completed: () => get("_leafDayShortenerCrafted"),
      do: () => cliExecute("make day shortener"),
    },
    {
      name: "Peridot",
      ready: () => have($item`Peridot of Peril`),
      completed: () => get("_perilsForeseen", 0) >= 3,
      do: () => cliExecute(`throw peridot of peril at ${someone()}`),
      limit: { tries: 10 },
    },
    {
      name: "Crimbo Training",
      ready: () => have($item`Crimbo training manual`),
      completed: () => get("_crimboTraining"),
      do: () => cliExecute(`throw Crimbo training manual at ${someone()}`),
      limit: { tries: 30 },
    },
    {
      name: "Clover",
      completed: () => itemAmount($item`ten-leaf clover`) > 0,
      do: () => buy($item`ten-leaf clover`, 1),
    },
  ];
}
