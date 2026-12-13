import { Engine, type Quest, type Task } from "grimoire-kolmafia";
import { myFamiliar, print, useFamiliar, userConfirm } from "kolmafia";
import { $effects, have, uneffect } from "libram";

import { args, loginBreakfast } from "./args";
import { stooper, stooperHoldingLiver } from "./lib/organs";
import { ProfitTracker } from "./profits";

export type LoopsieTask = Task & {
  /** Bucket for the profit summary; defaults to "Other" */
  tracking?: string;
  /** Moves things out of Hagnk's, which the profit tracker can't value (see ProfitTracker) */
  pullsStorage?: boolean;
  /** If this is incomplete but not ready, the day is stuck rather than finished */
  blocking?: boolean;
  /** Nice to have: if it fails, say so and get on with the day instead of stopping */
  optional?: boolean;
};
export type LoopsieQuest = Quest<LoopsieTask>;

// Garbo can finish with Feel Lost still running, and it lasts past rollover. phccs leaves us
// Cowrruption from the weapon damage test, which caps base muscle and moxie at 30
const effectsThatDerailGarbo = $effects`Beaten Up, Feeling Lost, Teleportitis, Cowrruption`;

export class LoopsieEngine extends Engine<never, LoopsieTask> {
  // Login breakfast runs on every login, and building the value table isn't worth it there
  profits = args.list || loginBreakfast() ? undefined : new ProfitTracker();
  confirmed = new Set<string>();
  skipped = new Set<string>();

  constructor(tasks: LoopsieTask[], completed: string[]) {
    const skip = new Set(completed);
    super(
      tasks.map((t) => (skip.has(t.name) ? { ...t, completed: () => true } : t)),
      { default_task_options: { limit: { tries: 1 } } },
    );
    for (const name of skip) {
      if (!this.tasks_by_name.has(name)) print(`Unknown task in completed=: ${name}`, "red");
    }
  }

  execute(task: LoopsieTask): void {
    if (args.abort === task.name) throw `Abort requested before ${task.name}`;
    if (args.confirm && !this.confirmed.has(task.name)) {
      if (!userConfirm(`Execute ${task.name}?`)) throw `User declined ${task.name}`;
      this.confirmed.add(task.name);
    }

    try {
      super.execute(task);
    } catch (error) {
      if (!task.optional) throw error;
      print(`Skipping ${task.name} for this run: ${error}`, "red");
      this.skipped.add(task.name);
    } finally {
      // Anything can swap familiars, so put Stooper back rather than trusting every task to
      if (stooperHoldingLiver() && myFamiliar() !== stooper) useFamiliar(stooper);
      this.profits?.record(task.tracking ?? "Other", !task.pullsStorage);
    }
  }

  available(task: LoopsieTask): boolean {
    return !this.skipped.has(task.name) && super.available(task);
  }

  prepare(task: LoopsieTask): void {
    for (const effect of effectsThatDerailGarbo) {
      if (have(effect)) uneffect(effect);
    }
    super.prepare(task);
  }

  destruct(): void {
    super.destruct();
    this.profits?.print();
  }
}
