import { Args } from "grimoire-kolmafia";

export const args = Args.create(
  "loopsie",
  "gausie's full-day wrapper. Safe to rerun at any point. Use quest=nightcap,bedtime (or any other quests) to run just those parts.",
  {
    path: Args.string({
      help: "What to do after the aftercore leg.",
      options: [
        ["cs", "Ascend with phccs_gash and run phccs"],
        ["none", "Stay in aftercore today"],
      ],
      default: "cs",
    }),
    gash: Args.string({
      help: "Arguments passed to phccs_gash.",
      default: 'softcore class="Seal Clubber"',
    }),
    mode: Args.string({
      help: "How to spend turns.",
      options: [
        ["farm", "garbo, or freecandy on Halloween"],
        ["crimbo", "garbo nobarf, then the crimbo script"],
      ],
      default: "farm",
    }),
    crimbo: Args.string({
      help: "Arguments passed to the crimbo script in crimbo mode.",
      default: "",
    }),
    garbo: Args.string({
      help: 'Extra arguments for every garbo call, e.g. nobarf target="sausage goblin".',
      default: "",
    }),
    pvp: Args.boolean({
      help: "Break the hippy stone and spend fights.",
      default: true,
    }),
    rolloverbuffer: Args.number({
      help: "Refuse to start this many minutes before rollover.",
      default: 5,
    }),
    quest: Args.strings({
      help: "Only run these quests, comma-separated: Breakfast, Dailies, Errands, Crimbo, Aftercore, Run, Nightcap, Bedtime or Ascend.",
      setting: "",
    }),
    actions: Args.number({
      help: "Stop after executing this many tasks.",
    }),
    leaderboard: Args.string({
      help: "Print the museum leaderboard around us for this item (name or id) and exit.",
      setting: "",
    }),
    list: Args.flag({
      help: "Show the status of every task and exit.",
      setting: "",
    }),
    confirm: Args.flag({
      help: "Ask before executing each task.",
      setting: "",
    }),
    abort: Args.string({
      help: "Abort just before executing the named task.",
      setting: "",
    }),
    completed: Args.strings({
      help: "Comma-separated task names to treat as done for this run, to step around a bug.",
      setting: "",
    }),
  },
);

export const ascending = (): boolean => args.path !== "none";

/** Lower-cased quest names from quest=, empty meaning all of them */
export const wantedQuests = (): string[] =>
  (args.quest ?? []).map((q) => q.trim().toLowerCase()).filter((q) => q.length > 0);

/** What loginScript runs: `loopsie quest=breakfast,dailies,errands` */
const MORNING = ["breakfast", "dailies", "errands"];

/** A morning-only run, i.e. the login script, which shouldn't get in the way of a real run */
export const loginBreakfast = (): boolean => {
  const wanted = wantedQuests();
  return wanted.length > 0 && wanted.every((q) => MORNING.includes(q));
};
