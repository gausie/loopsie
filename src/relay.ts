import { displayAmount, myId, write } from "kolmafia";
import { $item, get, set } from "libram";

import { MuseumEntry, museumLeaderboard } from "./apis";
import { numberWithCommas } from "./lib";
import { loadProfits, ProfitRecord, totalProfits } from "./profits";

const toast = $item`toast`;

const escape = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const profitCells = (r: ProfitRecord): string =>
  [r.meat + r.items, r.meat, r.items, r.turns, Math.round(r.minutes)]
    .map((n) => `<td class="n">${numberWithCommas(n)}</td>`)
    .join("");

function profitsSection(): string {
  const records = loadProfits();
  const entries = Object.entries(records);
  if (entries.length === 0) return "<h2>Today</h2><p>Nothing recorded yet.</p>";

  const rows = entries.map(([tag, r]) => `<tr><td>${escape(tag)}</td>${profitCells(r)}</tr>`);
  return `<h2>Today</h2>
<table>
<tr><th></th><th>Total</th><th>Meat</th><th>Items</th><th>Turns</th><th>Min</th></tr>
${rows.join("\n")}
<tr class="total"><td>Total</td>${profitCells(totalProfits(records))}</tr>
</table>`;
}

const BOARD = "_loopsieToastBoard";

/** The ten collectors either side of us. The museum snapshots daily, so so does this */
function nearbyCollectors(): MuseumEntry[] {
  try {
    const cached = JSON.parse(get(BOARD, ""));
    if (Array.isArray(cached)) return cached;
  } catch {
    // Nothing cached yet today
  }
  const leaderboard = museumLeaderboard(toast);
  const me = leaderboard.find((e) => e.player.playerid === Number(myId()));
  const nearby = me ? leaderboard.filter((e) => Math.abs(e.rank - me.rank) <= 10) : [];
  if (leaderboard.length > 0) set(BOARD, JSON.stringify(nearby));
  return nearby;
}

/** Compared against our live count rather than the museum's */
function toastSection(): string {
  const mine = displayAmount(toast);
  const nearby = nearbyCollectors();
  const me = nearby.find((e) => e.player.playerid === Number(myId()));
  const heading = `<h2>Toast</h2><p>${numberWithCommas(mine)} in the display case.</p>`;
  if (!me) return `${heading}<p>Not on the museum leaderboard yet.</p>`;

  const rows = nearby.map((e) => {
    const isMe = e === me;
    const quantity = isMe ? mine : e.quantity;
    const diff = quantity - mine;
    return `<tr${isMe ? ' class="me"' : ""}><td class="n">${e.rank}</td><td><a href="showplayer.php?who=${e.player.playerid}">${escape(e.player.name)}</a></td><td class="n">${numberWithCommas(quantity)}</td><td class="n">${isMe ? "" : `${diff > 0 ? "+" : ""}${numberWithCommas(diff)}`}</td></tr>`;
  });
  return `${heading}<table><tr><th>#</th><th>Player</th><th>Toast</th><th>vs me</th></tr>${rows.join("\n")}</table>`;
}

export function main(): void {
  write(`<!doctype html>
<html><head><title>loopsie</title><style>
body { font-family: Arial, sans-serif; font-size: 13px; margin: 16px; }
table { border-collapse: collapse; margin-bottom: 16px; }
th, td { padding: 2px 8px; border-bottom: 1px solid #ddd; text-align: left; }
td.n { text-align: right; }
tr.total td, tr.me td { font-weight: bold; }
button { margin-bottom: 8px; }
</style></head><body>
<button onclick="location.reload()">Refresh</button>
${profitsSection()}
${toastSection()}
</body></html>`);
}
