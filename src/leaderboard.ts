import { abort, displayAmount, Item, myId, print, toItem } from "kolmafia";

import { type MuseumEntry, museumLeaderboard } from "./apis";
import { numberWithCommas } from "./lib";

export const isMe = (e: MuseumEntry): boolean => e.player.playerid === Number(myId());

/** Ten collectors either side of us, or null if the museum had nothing for this item */
export function nearbyCollectors(item: Item, range = 10): MuseumEntry[] | null {
  const leaderboard = museumLeaderboard(item);
  if (leaderboard.length === 0) return null;
  const me = leaderboard.find(isMe);
  return me ? leaderboard.filter((e) => Math.abs(e.rank - me.rank) <= range) : [];
}

export function parseItem(nameOrId: string): Item {
  const item = /^\d+$/.test(nameOrId.trim()) ? Item.get(Number(nameOrId)) : toItem(nameOrId);
  if (item === Item.none) abort(`Unknown item: ${nameOrId}`);
  return item;
}

/** Our live display case count against the museum's last daily snapshot of everyone else */
export function printLeaderboard(item: Item): void {
  const mine = displayAmount(item);
  print(`${item}: ${numberWithCommas(mine)} in the display case`, "blue");
  const nearby = nearbyCollectors(item);
  if (nearby === null) {
    print("The museum has no collectors for this item.");
    return;
  }
  if (nearby.length === 0) {
    print("Not on the museum leaderboard yet.");
    return;
  }
  for (const e of nearby) {
    const quantity = isMe(e) ? mine : e.quantity;
    const diff = quantity - mine;
    const vs = isMe(e) ? "" : ` (${diff > 0 ? "+" : ""}${numberWithCommas(diff)})`;
    print(
      `${e.rank}. ${e.player.name}: ${numberWithCommas(quantity)}${vs}`,
      isMe(e) ? "blue" : "black",
    );
  }
}
