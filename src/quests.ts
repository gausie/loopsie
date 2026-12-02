import { ascending } from "./args";
import { LoopsieQuest, LoopsieTask } from "./engine";
import { ascendedToday, kingLiberated } from "./lib";
import { lastLeg, legSpent, preAscension } from "./strategy";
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
import { garbo, spend, spendAgain } from "./tasks/garbo";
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
      ready: kingLiberated,
      tasks: [when(ascendedToday, kingFreed()), clearKmails(), garbo(), spend(), spendAgain()],
    },
    {
      name: "Run",
      // Not gated on daycount, so a run that spilled past rollover still gets finished
      ready: () => !kingLiberated(),
      completed: kingLiberated,
      tasks: [shatter(), phccs()],
    },
    nightcapQuest(),
    ...(ascending()
      ? [{ name: "Ascend", ready: preAscension, completed: ascendedToday, tasks: [ascend()] }]
      : []),
  ];
}
