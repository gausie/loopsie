import { Args, getTasks } from "grimoire-kolmafia";
import { abort, print } from "kolmafia";
import { sinceKolmafiaRevision } from "libram";

import { args } from "./args";
import { LoopsieEngine } from "./engine";
import { debug, rolloverForecast, secondsUntilRollover } from "./lib";
import { quests } from "./quests";
import { strategy } from "./strategy";

function listTasks(engine: LoopsieEngine): void {
  for (const task of engine.tasks) {
    if (task.completed()) debug(`${task.name}: done`, "gray");
    else if (engine.available(task)) debug(`${task.name}: available`);
    else debug(`${task.name}: not ready`, "red");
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

export function main(command = ""): void {
  sinceKolmafiaRevision(29000);

  Args.fill(args, command);
  if (args.help) {
    Args.showHelp(args);
    return;
  }
  if (!["cs", "none"].includes(args.path)) abort(`Unknown path ${args.path}`);
  if (!["farm", "crimbo"].includes(args.mode)) abort(`Unknown mode ${args.mode}`);

  const completed = (args.completed ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const minutes = Math.floor(secondsUntilRollover() / 60);
  if (!args.list && minutes < args.rolloverbuffer) {
    abort(`Only ${minutes} minutes until rollover; not starting.`);
  }
  const all = quests();
  const wanted = args.quest?.toLowerCase();
  const selected = wanted ? all.filter((q) => q.name.toLowerCase() === wanted) : all;
  if (selected.length === 0) {
    abort(`Unknown quest ${args.quest}; choose from ${all.map((q) => q.name).join(", ")}`);
  }

  print(`Spending turns with: ${strategy().name}`, "blue");

  // The engine overrides a pile of prefs as soon as it's constructed, so always destruct it
  const engine = new LoopsieEngine(getTasks(selected), completed);
  try {
    if (args.list) listTasks(engine);
    else engine.run(args.actions);
  } finally {
    engine.destruct();
  }

  if (!args.list) summarise(engine, wanted ? selected[0].name : "Day");
}
