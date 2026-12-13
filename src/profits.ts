import { makeValue } from "garbo-lib";
import { gametimeToInt, myAscensions, myTurncount, print } from "kolmafia";
import { Session, set } from "libram";

import { numberWithCommas } from "./lib/formatting";
import { kingLiberated } from "./lib/game";
import { getJson } from "./lib/prefs";

const PROFIT_PREF = "_loopsieProfits";

export type ProfitRecord = { meat: number; items: number; turns: number; minutes: number };
const emptyRecord = (): ProfitRecord => ({ meat: 0, items: 0, turns: 0, minutes: 0 });
type Records = Record<string, ProfitRecord>;

export function loadProfits(): Records {
  const records = getJson(PROFIT_PREF);
  return records && typeof records === "object" ? (records as Records) : {};
}

export function totalProfits(records: Records): ProfitRecord {
  return Object.values(records).reduce<ProfitRecord>(
    (sum, r) => ({
      meat: sum.meat + r.meat,
      items: sum.items + r.items,
      turns: sum.turns + r.turns,
      minutes: sum.minutes + r.minutes,
    }),
    emptyRecord(),
  );
}

/**
 * Attributes meat, item value, turns and wall time to whatever tag is passed to record().
 * Sessions don't survive ascending, so a record spanning one is reset instead of saved.
 *
 * libram's Session adds mafia's per-login inventory tally to the absolute contents of Hagnk's, so
 * pulling reads as losing everything pulled, and mafia relearning storage when the king is freed
 * reads as gaining it all. Records spanning either keep their turns and time but not their value.
 */
export class ProfitTracker {
  records = loadProfits();
  // Building the value table walks every item, so only pay for it once something is recorded
  value?: ReturnType<typeof makeValue>["value"];
  session!: Session;
  turns!: number;
  time!: number;
  ascensions!: number;
  liberated!: boolean;

  constructor() {
    this.reset();
  }

  reset(session = Session.current()): void {
    this.session = session;
    this.turns = myTurncount();
    this.time = gametimeToInt();
    this.ascensions = myAscensions();
    this.liberated = kingLiberated();
  }

  record(tag: string, valued = true): void {
    if (this.ascensions !== myAscensions()) {
      this.reset();
      return;
    }

    const now = Session.current();
    const record = (this.records[tag] ??= emptyRecord());
    if (valued && this.liberated === kingLiberated()) {
      const value = (this.value ??= makeValue().value);
      // Historical prices up to a week old are fine here and spare a mall search per new item
      const diff = now.diff(this.session).value((item) => value(item, true));
      record.meat += diff.meat;
      record.items += diff.items;
    }
    record.turns += myTurncount() - this.turns;
    record.minutes += (gametimeToInt() - this.time) / 60_000;

    set(PROFIT_PREF, JSON.stringify(this.records));
    this.reset(now);
  }

  print(): void {
    const entries = Object.entries(this.records);
    if (entries.length === 0) return;
    const total = totalProfits(this.records);

    print("");
    print("== loopsie today ==", "blue");
    for (const [tag, r] of entries) {
      print(
        `${tag}: ${numberWithCommas(r.meat)} meat + ${numberWithCommas(r.items)} items, ${r.turns} turns, ${Math.round(r.minutes)} min`,
      );
    }
    print(
      `Total: ${numberWithCommas(total.meat + total.items)} (${numberWithCommas(total.meat)} meat + ${numberWithCommas(total.items)} items), ${total.turns} turns, ${Math.round(total.minutes)} min`,
      "blue",
    );
  }
}
