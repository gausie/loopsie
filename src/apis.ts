import { type Item, myId, visitUrl } from "kolmafia";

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
    | { collections?: MuseumEntry[] }
    | undefined;
  return json?.collections ?? [];
}

type PricegunEntry = { itemId: number; value?: { __decimal__: string } };

/**
 * Recent mall sale prices from pricegun.loathers.net by item id, in one request. It answers one id
 * with a bare object and several with an array, and leaves out ids it knows nothing about.
 */
export function pricegunValues(items: Item[]): Map<number, number> {
  const ids = items.filter((i) => i.tradeable).map((i) => i.id);
  const prices = new Map<number, number>();
  if (ids.length === 0) return prices;
  const json = fetchJson(`https://pricegun.loathers.net/api/${ids.join(",")}`);
  const entries = (Array.isArray(json) ? json : json ? [json] : []) as PricegunEntry[];
  for (const entry of entries) prices.set(entry.itemId, Number(entry.value?.__decimal__) || 0);
  return prices;
}

/** What each item would sell for, by pricegun, with zero for anything it doesn't know */
export function sellValues(items: Item[]): (item: Item) => number {
  const prices = pricegunValues(items);
  return (item) => prices.get(item.id) ?? 0;
}

/** Player ids that have verified with OAF, i.e. real people happy to be targeted by freebies */
export function verifiedPlayerIds(): number[] {
  const json = fetchJson("https://oaf.loathers.net/verified.json");
  return Array.isArray(json) ? json.map(Number) : [];
}

let verified: number[] | undefined;
/** A random real person to throw a freebie at */
export function randomVerifiedPlayer(): number {
  verified ??= verifiedPlayerIds();
  if (verified.length === 0) throw "No verified players to pick from";
  return verified[Math.floor(Math.random() * verified.length)];
}

/** wooledge.org tracks who has Jick's jar on offer; tell it we've seen it */
export function reportJickJar(): void {
  visitUrl(`http://wooledge.org/jickjar.php?pid=${myId()}`, true);
}
