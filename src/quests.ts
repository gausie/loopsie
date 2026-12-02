import { ascending } from "./args";
import { LoopsieQuest, LoopsieTask } from "./engine";
import { ascendedToday, kingLiberated } from "./lib";
import { lastLeg, legSpent, preAscension } from "./strategy";
import {
  aftercoreBreakfast,
  backupCamera,
  conspiracyPanel,
  familiarGear,
  fishermansSacks,
  fortuneTeller,
  isMain,
  mafiaBreakfast,
  raffle,
  rainDoh,
  randomCaps,
  universalSeasoning,
} from "./tasks/breakfast";
import {
  adventCalendar,
  clearKmails,
  displayToast,
  nightwear,
  pullAll,
  scepter,
} from "./tasks/day";
import { garbo, spend, spendAgain } from "./tasks/garbo";
import {
  cargoPocket,
  clipArt,
  homeClan,
  pirateBellow,
  protection,
  sausages,
  selfEsteem,
  swimSprints,
} from "./tasks/logout";
import {
  coolerYeti,
  daycare,
  dayShortener,
  mayday,
  nightcap,
  nightcapFill,
  stooperDistillate,
  vampOut,
} from "./tasks/nightcap";
import { pvp, shatter } from "./tasks/pvp";
import { ascend, phccs } from "./tasks/run";

const optional = (task: LoopsieTask): LoopsieTask => ({ ...task, optional: true });

function when(condition: () => boolean, task: LoopsieTask): LoopsieTask {
  const ready = task.ready;
  return { ...task, ready: () => condition() && (ready?.() ?? true) };
}

/**
 * End-of-day tasks for whichever aftercore leg we're in. The engine takes the first available
 * task, so this sits after the garbo-running quests and before Ascend.
 */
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
      when(preAscension, nightcapFill()),
      nightcap(),
      when(preAscension, mayday()),
      when(lastLeg, scepter()),
      when(lastLeg, { ...pullAll(), after: ["Nightcap"] }),
      // After pull all, and late enough that the day's toast has all turned up
      when(lastLeg, { ...displayToast(), after: ["Pull All"] }),
      // Protection comes after anything that hands us items, and closets what's left to steal
      ...[
        pirateBellow(),
        cargoPocket(),
        sausages(),
        clipArt(),
        selfEsteem(),
        protection(),
        swimSprints(),
        homeClan(),
      ].map((t) => when(lastLeg, optional({ ...t, after: ["Nightcap"] }))),
      when(lastLeg, { ...nightwear(), after: ["Nightcap", "Home Clan"] }),
    ],
  };
}

/**
 * Dailies, run at login (loginScript is `loopsie quest=breakfast`) and again after the king is
 * freed, since mafia resets breakfast then and aftercore opens up the mall. Other characters just
 * get mafia's breakfast.
 */
function breakfastQuest(): LoopsieQuest {
  return {
    name: "Breakfast",
    tasks: [
      ...[
        randomCaps(),
        rainDoh(),
        ...familiarGear(),
        aftercoreBreakfast(),
        fortuneTeller(),
        conspiracyPanel(),
        fishermansSacks(),
      ].map((t) => when(isMain, t)),
      mafiaBreakfast(),
      ...[raffle(), backupCamera(), universalSeasoning(), shatter()].map((t) => when(isMain, t)),
    ].map(optional),
  };
}

export function quests(): LoopsieQuest[] {
  return [
    breakfastQuest(),
    // Only needs the campground, so it doesn't care which leg of the day we're in
    { name: "Crimbo", tasks: [adventCalendar()] },
    {
      name: "Aftercore",
      ready: kingLiberated,
      tasks: [clearKmails(), garbo(), spend(), spendAgain()],
    },
    {
      name: "Run",
      // Not gated on daycount, so a run that spilled past rollover still gets finished
      ready: () => !kingLiberated(),
      completed: kingLiberated,
      tasks: [phccs()],
    },
    nightcapQuest(),
    ...(ascending()
      ? [{ name: "Ascend", ready: preAscension, completed: ascendedToday, tasks: [ascend()] }]
      : []),
  ];
}
