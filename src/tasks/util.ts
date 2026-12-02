import { LoopsieTask } from "../engine";
import { cliExecuteThrow, isDone, markDone } from "../lib";

/**
 * A task for a CLI command whose effects we can't cheaply observe from game state. The command
 * must succeed for the flag to be set, so an abort part way through will be retried next run.
 */
export function once(
  name: string,
  command: string | (() => void),
  scope: "day" | "ascension",
  extra: Partial<LoopsieTask> = {},
): LoopsieTask {
  return {
    name,
    completed: () => isDone(name, scope),
    do: typeof command === "string" ? () => cliExecuteThrow(command) : command,
    post: () => markDone(name, scope),
    limit: { tries: 1 },
    ...extra,
  };
}
