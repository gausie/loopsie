import { canInteract, cliExecute, inBadMoon, isUnrestricted } from "kolmafia";
import { $item, Clan, get, have } from "libram";

import type { LoopsieTask } from "../../engine";
import { HOME_CLAN } from "../../lib/game";

/** In run we want incompat, incompat, compat. Out of run we want profit */
export const fortuneTeller = (): LoopsieTask => ({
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
