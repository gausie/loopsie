import { get } from "libram";

import { ascending } from "./args";
import { LoopsieQuest, LoopsieTask } from "./engine";
import { ascendedToday, stooperDrunk } from "./lib";
import { firstPassDone, turnsSpent } from "./strategy";
import {
  adventCalendar,
  clearKmails,
  displayToast,
  logout,
  nightwear,
  pullAll,
  pvp,
  scepter,
} from "./tasks/day";
import { garbo, spendAgain, spendTurns } from "./tasks/garbo";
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
import { ascend, kingFreed, phccs, shatter } from "./tasks/run";

const kingLiberated = (): boolean => get("kingLiberated");

/** In aftercore with an ascension still to come today */
const preAscension = (): boolean => ascending() && kingLiberated() && !ascendedToday();

/** In aftercore with nothing after this but rollover */
const lastLeg = (): boolean => kingLiberated() && !preAscension();

/** This leg's turns have been spent, so it's safe to start winding down */
function legSpent(): boolean {
  if (preAscension()) return firstPassDone();
  return turnsSpent() || stooperDrunk();
}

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
      when(lastLeg, { ...logout(), after: ["Nightcap"] }),
      when(lastLeg, { ...nightwear(), after: ["Nightcap", "GausieLogout"] }),
    ],
  };
}

export function quests(): LoopsieQuest[] {
  return [
    // Only needs the campground, so it doesn't care which leg of the day we're in
    { name: "Crimbo", tasks: [adventCalendar()] },
    {
      name: "Aftercore",
      ready: () => kingLiberated() && !ascendedToday(),
      completed: ascendedToday,
      tasks: [
        clearKmails(),
        displayToast(),
        ...(ascending()
          ? [garbo(true), spendTurns(true), spendAgain()]
          : [garbo(false), spendTurns(false)]),
      ],
    },
    {
      name: "Run",
      // Not gated on daycount, so a run that spilled past rollover still gets finished
      ready: () => !kingLiberated(),
      completed: kingLiberated,
      tasks: [shatter(), phccs()],
    },
    {
      name: "Post-run",
      ready: () => ascendedToday() && kingLiberated(),
      tasks: [kingFreed(), garbo(false), spendTurns(false)],
    },
    nightcapQuest(),
    ...(ascending()
      ? [{ name: "Ascend", ready: preAscension, completed: ascendedToday, tasks: [ascend()] }]
      : []),
  ];
}
