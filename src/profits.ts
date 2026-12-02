import { makeValue } from "garbo-lib";
import { gametimeToInt, myAscensions, myTurncount, print } from "kolmafia";
import { get, Session, set } from "libram";

import { numberWithCommas } from "./lib";

const PROFIT_PREF = "_loopsieProfits";

const { value } = makeValue();

type ProfitRecord = { order: number; meat: number; items: number; turns: number; minutes: number };
type Records = Record<string, ProfitRecord>;

function load(): Records {
  try {
    return JSON.parse(get(PROFIT_PREF, "") || "{}");
  } catch {
    return {};
  }
}

/**
 * Attributes meat, item value, turns and wall time to whatever tag is passed to record().
 * Sessions don't survive ascending, so a record spanning one is reset instead of saved.
 */
export class ProfitTracker {
  records = load();
  session = Session.current();
  turns = myTurncount();
  time = gametimeToInt();
  ascensions = myAscensions();

  reset(): void {
    this.session = Session.current();
    this.turns = myTurncount();
    this.time = gametimeToInt();
    this.ascensions = myAscensions();
  }

  record(tag: string): void {
    if (this.ascensions !== myAscensions()) {
      this.reset();
      return;
    }

    const diff = Session.current().diff(this.session).value(value);
    const record = (this.records[tag] ??= {
      order: Object.keys(this.records).length,
      meat: 0,
      items: 0,
      turns: 0,
      minutes: 0,
    });
    record.meat += diff.meat;
    record.items += diff.items;
    record.turns += myTurncount() - this.turns;
    record.minutes += (gametimeToInt() - this.time) / 60_000;

    set(PROFIT_PREF, JSON.stringify(this.records));
    this.reset();
  }

  print(): void {
    const entries = Object.entries(this.records).sort(([, a], [, b]) => a.order - b.order);
    if (entries.length === 0) return;

    print("");
    print("== loopsie today ==", "blue");
    const total = { meat: 0, items: 0, turns: 0, minutes: 0 };
    for (const [tag, r] of entries) {
      print(
        `${tag}: ${numberWithCommas(r.meat)} meat + ${numberWithCommas(r.items)} items, ${r.turns} turns, ${Math.round(r.minutes)} min`,
      );
      total.meat += r.meat;
      total.items += r.items;
      total.turns += r.turns;
      total.minutes += r.minutes;
    }
    print(
      `Total: ${numberWithCommas(total.meat + total.items)} (${numberWithCommas(total.meat)} meat + ${numberWithCommas(total.items)} items), ${total.turns} turns, ${Math.round(total.minutes)} min`,
      "blue",
    );
  }
}
