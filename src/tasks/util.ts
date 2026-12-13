import { Item, type Skill, use, useSkill } from "kolmafia";
import { get, have } from "libram";

import type { LoopsieTask } from "../engine";
import { isDone, markDone, type Scope } from "../lib/flags";
import { cliExecuteThrow } from "../lib/game";

/**
 * A task for a CLI command whose effects we can't cheaply observe from game state. The command
 * must succeed for the flag to be set, so an abort part way through will be retried next run.
 */
export function once(
  name: string,
  command: string | (() => void),
  scope: Scope,
  extra: Partial<LoopsieTask> = {},
): LoopsieTask {
  return {
    name,
    completed: () => isDone(name, scope),
    do: typeof command === "string" ? () => cliExecuteThrow(command) : command,
    post: () => markDone(name, scope),
    ...extra,
  };
}

/** Use an item or cast a skill once a day, going by the pref mafia keeps for it */
export function daily(thing: Item | Skill, pref: string, name = `${thing}`): LoopsieTask {
  return {
    name,
    ready: () => have(thing),
    completed: () => get(pref, false),
    do: () => (thing instanceof Item ? use(thing) : useSkill(thing)),
  };
}

/** A task whose failure is reported but doesn't stop the run */
export const optional = (task: LoopsieTask): LoopsieTask => ({ ...task, optional: true });

/** A task that also waits on a condition of ours, on top of its own ready */
export function when(condition: () => boolean, task: LoopsieTask): LoopsieTask {
  const ready = task.ready;
  return { ...task, ready: () => condition() && (ready?.() ?? true) };
}
