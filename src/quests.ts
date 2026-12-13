import { canInteract } from "kolmafia";

import { ascending } from "./args";
import type { LoopsieQuest, LoopsieTask } from "./engine";
import { isDevster, kingLiberated } from "./lib";
import { lastLeg, legSpent, preAscension } from "./strategy";
import {
  homeClan,
  pirateBellow,
  protection,
  rolloverTopUp,
  selfEsteem,
  swimSprints,
} from "./tasks/bedtime";
import { dailies, errands, mafiaBreakfast } from "./tasks/breakfast";
import { clearKmails, displayToast, nightwear, pullAll } from "./tasks/day";
import { garbo, spend, spendAgain } from "./tasks/garbo";
import { dayShortener, mayday, nightcap, nightcapped } from "./tasks/nightcap";
import { pvp, shatter } from "./tasks/pvp";
import { adventCalendar } from "./tasks/resources/adventCalendar";
import { scepter } from "./tasks/resources/augustScepter";
import { spendStatsWithBcz } from "./tasks/resources/bloodCubicZirconia";
import { daycare } from "./tasks/resources/boxingDaycare";
import { cargoPocket } from "./tasks/resources/cargoShorts";
import { clipArt } from "./tasks/resources/clipArt";
import { coolerYeti } from "./tasks/resources/coolerYeti";
import { cupOf13s } from "./tasks/resources/cupOf13s";
import { sausages } from "./tasks/resources/sausages";
import { stooperDistillate } from "./tasks/resources/stooper";
import { thanksgarden } from "./tasks/resources/thanksgarden";
import { trainSetForTheNight } from "./tasks/resources/trainSet";
import { vampOut } from "./tasks/resources/vampireFangs";
import { ascend, phccs } from "./tasks/run";

const optional = (task: LoopsieTask): LoopsieTask => ({ ...task, optional: true });

function when(condition: () => boolean, task: LoopsieTask): LoopsieTask {
  const ready = task.ready;
  return { ...task, ready: () => condition() && (ready?.() ?? true) };
}

/**
 * The morning: run at login (see MORNING) and again by every full run, which picks up the
 * post-CS leg where mafia resets breakfast and the mall opens up.
 */
function morningQuests(): LoopsieQuest[] {
  return [
    { name: "Breakfast", ready: () => !isDevster(), tasks: [optional(mafiaBreakfast())] },
    { name: "Dailies", tasks: [...dailies(), shatter()].map(optional) },
    { name: "Errands", ready: canInteract, tasks: errands().map(optional) },
  ];
}

/** Winding down whichever aftercore leg we're in, up to and including the nightcap */
function nightcapQuest(): LoopsieQuest {
  return {
    name: "Nightcap",
    ready: () => kingLiberated() && legSpent(),
    tasks: [
      pvp(),
      stooperDistillate(),
      when(preAscension, vampOut()),
      when(preAscension, daycare()),
      when(preAscension, dayShortener()),
      coolerYeti(),
      spendAgain(),
      nightcap(),
      when(preAscension, mayday()),
      when(preAscension, spendStatsWithBcz()),
    ],
  };
}

/** The last leg's bedtime, once the nightcap is down. List order is the order they run in */
function bedtimeQuest(): LoopsieQuest {
  return {
    name: "Bedtime",
    ready: () => lastLeg() && nightcapped(),
    tasks: [
      scepter(),
      pullAll(),
      // After pull all, and late enough that the day's toast has all turned up
      displayToast(),
      // Protection comes after anything that hands us items, and closets what's left to steal
      ...[
        pirateBellow(),
        cargoPocket(),
        sausages(),
        clipArt(),
        selfEsteem(),
        thanksgarden(),
        protection(),
        swimSprints(),
        homeClan(),
      ].map(optional),
      nightwear(),
      optional(rolloverTopUp()),
    ],
  };
}

export function quests(): LoopsieQuest[] {
  return [
    ...morningQuests(),
    // Only needs the campground, so it doesn't care which leg of the day we're in
    { name: "Crimbo", tasks: [adventCalendar()] },
    {
      name: "Aftercore",
      ready: kingLiberated,
      tasks: [
        optional(clearKmails()),
        when(lastLeg, trainSetForTheNight()),
        optional(cupOf13s()),
        garbo(),
        spend(),
      ],
    },
    // phccs is done once the king is freed; not gated on daycount, so a run that spilled past
    // rollover still gets finished
    { name: "Run", tasks: [phccs()] },
    nightcapQuest(),
    bedtimeQuest(),
    ...(ascending() ? [{ name: "Ascend", ready: preAscension, tasks: [ascend()] }] : []),
  ];
}
