import { Item, visitUrl } from "kolmafia";

/** One collector on museum.loathers.net, which snapshots everyone's display case once a day */
export type MuseumEntry = {
  rank: number;
  player: { playerid: number; name: string };
  quantity: number;
};

export function museumLeaderboard(item: Item): MuseumEntry[] {
  try {
    const json = JSON.parse(visitUrl(`http://museum.loathers.net/api/item/${item.id}`));
    return json.collections ?? [];
  } catch {
    return [];
  }
}
