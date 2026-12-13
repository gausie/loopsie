import { Args, getTasks } from "grimoire-kolmafia";
import { abort, print } from "kolmafia";
import { get, set, sinceKolmafiaRevision } from "libram";

import { args, loginBreakfast, wantedQuests } from "./args";
import { LoopsieEngine } from "./engine";
import { printLeaderboard } from "./leaderboard";
import { rolloverForecast, secondsUntilRollover } from "./lib/rollover";
import { parseItem } from "./lib/strings";
import { quests } from "./quests";
import { strategy } from "./strategy";

function listTasks(engine: LoopsieEngine): void {
  for (const task of engine.tasks) {
    if (task.completed()) print(`${task.name}: done`, "gray");
    else if (engine.available(task)) print(`${task.name}: available`);
    else print(`${task.name}: not ready`, "red");
  }
}

function summarise(engine: LoopsieEngine, scope: string): void {
  const next = engine.getNextTask();
  if (next) {
    print(`Next: ${next.name}`, "blue");
    return;
  }

  const blockers = engine.tasks.filter((t) => t.blocking && !t.completed());
  if (blockers.length > 0) {
    print(`Stopped: waiting on ${blockers.map((t) => t.name).join(", ")}`, "red");
    return;
  }

  const { start, lost } = rolloverForecast();
  print(`${scope} complete.`, "green");
  print(`Tomorrow starts with ${start} turns.`);
  if (lost > 0) print(`Losing ${lost} turns to the rollover cap.`, "red");
}

// Set while the engine runs, so a relog part way through doesn't start a second loopsie from the
// login script. A crash can leave it set, but the next full run does breakfast anyway.
const RUNNING = "_loopsieRunning";

export function main(command = ""): void {
  sinceKolmafiaRevision(29000);

  Args.fill(args, command);
  if (args.help) {
    Args.showHelp(args);
    return;
  }

  if (args.leaderboard) {
    printLeaderboard(parseItem(args.leaderboard));
    return;
  }

  const completed = (args.completed ?? []).filter((s) => s.length > 0);
  const minutes = Math.floor(secondsUntilRollover() / 60);
  if (!args.list && minutes < args.rolloverbuffer) {
    abort(`Only ${minutes} minutes until rollover; not starting.`);
  }
  const all = quests();
  const wanted = wantedQuests();
  const unknown = wanted.filter((w) => !all.some((q) => q.name.toLowerCase() === w));
  if (unknown.length > 0) {
    abort(`Unknown quest ${unknown.join(", ")}; choose from ${all.map((q) => q.name).join(", ")}`);
  }
  const selected =
    wanted.length > 0 ? all.filter((q) => wanted.includes(q.name.toLowerCase())) : all;

  if (loginBreakfast() && get(RUNNING, false)) {
    print("loopsie is mid-run; it'll do breakfast itself.");
    return;
  }
  if (!loginBreakfast()) print(`Spending turns with: ${strategy().name}`, "blue");

  // The engine overrides a pile of prefs as soon as it's constructed, so always destruct it
  const engine = new LoopsieEngine(getTasks(selected), completed);
  if (args.list) {
    try {
      listTasks(engine);
    } finally {
      engine.destruct();
    }
    return;
  }

  try {
    set(RUNNING, true);
    engine.run(args.actions);
  } finally {
    set(RUNNING, false);
    engine.destruct();
  }
  summarise(engine, wanted.length > 0 ? selected.map((q) => q.name).join(" + ") : "Day");
}
