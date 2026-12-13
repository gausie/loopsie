import { Raffle } from "libram";

import { sellValues } from "../../apis";
import type { LoopsieTask } from "../../engine";
import { once } from "../util";

/** Spend a hundredth of the expected prize value on tickets, capped at 111 tickets */
export const raffle = (): LoopsieTask =>
  once(
    "Raffle",
    () => {
      if (!Raffle.accessible()) return;
      const [first, second] = Raffle.getRafflePrizes();
      const value = sellValues([first, second]);
      const budget = Math.min((value(first) + value(second) * 3) / 4 / 100, 1_110_000);
      const tickets = Math.ceil(budget / 10_000);
      if (tickets > Raffle.currentTickets()) Raffle.buyTicketsUpTo(tickets);
    },
    "day",
  );
