import {
  availableAmount,
  canInteract,
  cliExecute,
  hippyStoneBroken,
  Item,
  isCoinmasterItem,
  pvpAttacksLeft,
  retrieveItem,
  runChoice,
  sellPrice,
  use,
  visitUrl,
} from "kolmafia";
import { $coinmaster, $item, get, set } from "libram";

import { sellValues } from "../apis";
import { args } from "../args";
import type { LoopsieTask } from "../engine";
import { buyPrice } from "../lib/pricing";

import { once } from "./util";

const swaggerShop = $coinmaster`The Swagger Shop`;

const FIGHT_VALUE = "_loopsieFightValue";

/**
 * A fight is worth the swagger it earns, valued at the best thing the Swagger Shop sells. That's
 * a price lookup per item, so it's worked out once a day.
 */
function fightValue(): number {
  const cached = get(FIGHT_VALUE, 0);
  if (cached > 0) return cached;
  const goods = Item.all().filter((item) => item.seller === swaggerShop && isCoinmasterItem(item));
  const price = sellValues(goods);
  const values = goods.map((item) => {
    const cost = sellPrice(swaggerShop, item);
    return cost > 0 ? price(item) / cost : 0;
  });
  const value = Math.max(0, ...values);
  set(FIGHT_VALUE, value);
  // CONSUME and garbo both weigh fight-granting items against this
  set("CONSUME.PVPVALUE", value);
  set("garbo_valueOfPvPFight", value);
  return value;
}

function increaseFights(): void {
  if (!canInteract()) return;
  const value = fightValue();

  const ade = $item`Meteorite-Ade`;
  const ades = 3 - get("_meteoriteAdesUsed");
  if (ades > 0 && buyPrice(ade) < value * 5) {
    retrieveItem(ade, ades);
    use(ade, ades);
  }

  const kit = $item`CSA fire-starting kit`;
  if (!get("_fireStartingKitUsed") && availableAmount(kit) > 0) {
    retrieveItem(kit);
    visitUrl(`inv_use.php?pwd&which=99&whichitem=${kit.id}`);
    runChoice(1);
  }

  const diploma = $item`School of Hard Knocks Diploma`;
  if (!get("_hardKnocksDiplomaUsed") && availableAmount(diploma) > 0) {
    retrieveItem(diploma);
    use(diploma);
  }
}

/** Buy extra fights first if they're worth it, then hand over to pvp_mab */
export const pvp = (): LoopsieTask =>
  once(
    "PvP",
    () => {
      increaseFights();
      if (pvpAttacksLeft() > 0) cliExecute("pvp_mab");
    },
    "ascension",
    { ready: () => args.pvp, tracking: "PvP" },
  );

/** Break the stone and pledge to a side, so fights start accruing */
export function shatter(): LoopsieTask {
  return {
    name: "Shatter",
    ready: () => args.pvp,
    completed: hippyStoneBroken,
    do: () => {
      visitUrl("peevpee.php?confirm=on&action=smashstone&pwd");
      if (visitUrl("peevpee.php?place=fight").includes("Pledge allegiance to")) {
        visitUrl("peevpee.php?action=pledge&place=fight&pwd");
      }
    },
  };
}
