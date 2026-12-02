import { Item, myId, visitUrl } from "kolmafia";

// Every outside service loopsie talks to, so their quirks live in one place

function fetchJson(url: string): unknown {
  try {
    return JSON.parse(visitUrl(url));
  } catch {
    return undefined;
  }
}

/** One collector on museum.loathers.net, which snapshots everyone's display case once a day */
export type MuseumEntry = {
  rank: number;
  player: { playerid: number; name: string };
  quantity: number;
};

export function museumLeaderboard(item: Item): MuseumEntry[] {
  const json = fetchJson(`http://museum.loathers.net/api/item/${item.id}`) as
    { collections?: MuseumEntry[] } | undefined;
  return json?.collections ?? [];
}

/** Recent mall sale price from pricegun.loathers.net; 0 when it doesn't know */
export function pricegunValue(item: Item): number {
  if (!item.tradeable) return 0;
  const json = fetchJson(`https://pricegun.loathers.net/api/${item.id}`) as
    { value?: number | string | { __decimal__: number } } | undefined;
  const value = json?.value;
  return Number(typeof value === "object" ? value.__decimal__ : (value ?? 0)) || 0;
}

/** Player ids that have verified with OAF, i.e. real people happy to be targeted by freebies */
export function verifiedPlayerIds(): number[] {
  const json = fetchJson("https://oaf.loathers.net/verified.json");
  return Array.isArray(json) ? json.map(Number) : [];
}

/** wooledge.org tracks who has Jick's jar on offer; tell it we've seen it */
export function reportJickJar(): void {
  visitUrl(`http://wooledge.org/jickjar.php?pid=${myId()}`, true);
}
