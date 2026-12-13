import {
  cupOf13sTier,
  Effect,
  haveEffect,
  historicalPrice,
  Item,
  inebrietyLimit,
  mallPrice,
  myAdventures,
  myInebriety,
  print,
  retrieveItem,
} from "kolmafia";
import { $effect, CupOfThirteens, get, SongBoom, sum } from "libram";

import type { LoopsieTask } from "../../engine";
import { isDone, markDone, numberWithCommas } from "../../lib";
import { preAscension } from "../../strategy";

const NAME = "Cup of 13s";

type Ingredient = {
  item: Item;
  adventures: number;
  effect?: Effect;
  turns: number;
};

type Drink = {
  ingredients: [Ingredient, Ingredient, Ingredient];
  adventures: number;
  value: number;
};

// Libram doesn't export this. Whatever part of the tier doesn't become adventures becomes effect
const adventuresFrom = (item: Item): number => Math.min(cupOf13sTier(item), 1 + (item.id % 5));

function ingredient(item: Item): Ingredient {
  const [result, amount] = CupOfThirteens.resultFrom(item);
  const effect = result instanceof Effect ? result : undefined;
  return { item, adventures: adventuresFrom(item), effect, turns: effect ? amount : 0 };
}

// Mirrors garbo's valuation of +meat at Barf Mountain, so this agrees with what garbo will do
const songboomMeat = (): number =>
  SongBoom.have() &&
  (SongBoom.songChangesLeft() > 0 || SongBoom.song() === "Total Eclipse of Your Meat")
    ? 25
    : 0;

// Garbo's value for item drop depends on its target, so it only gets a meat a turn: enough to
// pick it over nothing when the drinks otherwise cost the same
const effectValues = new Map<Effect, () => number>([
  [$effect`Runneth On Empty`, () => 250 + songboomMeat()],
  [$effect`Runneth Over`, () => 1],
]);

/** Effects are lost when we ascend, so before the jump only this leg's turns can use them */
function usableTurns(effect: Effect, adventures: number): number {
  if (!preAscension()) return Infinity;
  return Math.max(0, myAdventures() + adventures - haveEffect(effect));
}

function evaluate(
  ingredients: [Ingredient, Ingredient, Ingredient],
  price: (item: Item) => number,
): Drink {
  const adventures = Math.min(
    sum(ingredients, (i) => i.adventures),
    get("_cupOf13sJewels"),
  );
  const turns = new Map<Effect, number>();
  for (const { effect, turns: t } of ingredients) {
    if (effect) turns.set(effect, (turns.get(effect) ?? 0) + t);
  }
  const effectValue = sum([...turns], ([effect, t]) => {
    const perTurn = effectValues.get(effect)?.() ?? 0;
    return perTurn * Math.min(t, usableTurns(effect, adventures));
  });
  return { ingredients, adventures, value: effectValue - sum(ingredients, (i) => price(i.item)) };
}

const better = (a: Drink, b: Drink): number => b.adventures - a.adventures || b.value - a.value;

/**
 * Most adventures first, then the best effect for the price. Ingredients that give the same
 * adventures and the same valued effect are interchangeable, so only the cheapest of each is
 * tried, priced from mafia's cache. The few best drinks are then priced properly.
 */
function bestDrink(): Drink | undefined {
  const cheapest = new Map<string, Ingredient>();
  for (const item of Item.all()) {
    if (!item.tradeable || !item.discardable || cupOf13sTier(item) <= 0) continue;
    if (historicalPrice(item) <= 0) continue;
    const i = ingredient(item);
    const valued =
      i.effect && i.turns > 0 && effectValues.has(i.effect) ? `${i.effect}:${i.turns}` : "";
    const key = `${i.adventures}:${valued}`;
    const current = cheapest.get(key);
    if (!current || historicalPrice(item) < historicalPrice(current.item)) cheapest.set(key, i);
  }

  const options = [...cheapest.values()];
  const drinks: Drink[] = [];
  for (let a = 0; a < options.length; a++) {
    for (let b = a; b < options.length; b++) {
      for (let c = b; c < options.length; c++) {
        drinks.push(evaluate([options[a], options[b], options[c]], historicalPrice));
      }
    }
  }

  const shortlist = drinks.sort(better).slice(0, 10);
  const prices = new Map<Item, number>();
  const price = (item: Item): number => {
    const known = prices.get(item);
    if (known !== undefined) return known;
    // Nothing listed comes back as zero or less, which would look free
    const listed = mallPrice(item);
    const p = listed > 0 ? listed : Infinity;
    prices.set(item, p);
    return p;
  };
  return shortlist.map((d) => evaluate(d.ingredients, price)).sort(better)[0];
}

function drinkFromCup(): void {
  const drink = bestDrink();
  if (!drink || !Number.isFinite(drink.value)) throw "Nothing affordable to put in the Cup of 13s";

  const items = drink.ingredients.map((i) => i.item) as [Item, Item, Item];
  print(
    `Cup of 13s: ${items.join(", ")} for ${drink.adventures} adventures, worth ${numberWithCommas(drink.value)} besides`,
  );
  for (const item of new Set(items)) {
    const count = items.filter((i) => i === item).length;
    if (!retrieveItem(count, item)) throw `Couldn't get ${count} ${item} for the Cup of 13s`;
  }
  if (!CupOfThirteens.drink(...items)) throw "Couldn't drink from the Cup of 13s";
}

/** Thirteen adventures for one drunkenness, once a day, before garbo plans its diet */
export function cupOf13s(): LoopsieTask {
  return {
    name: NAME,
    ready: () => CupOfThirteens.have() && myInebriety() < inebrietyLimit(),
    completed: () => isDone(NAME, "day") || get("_cupOf13sJewels") <= 0,
    do: drinkFromCup,
    post: () => markDone(NAME, "day"),
    tracking: "Organs",
  };
}
