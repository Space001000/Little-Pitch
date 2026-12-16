/* Ten seasons of club money, fast: our results come from team strength (like the other league games) instead of
   played matches, and a plain manager renews his best players within the board's rules and builds nothing.
   It checks that money neither drains away nor piles up, for each founding story.
   node tools/sim/money.mjs [seasons] [runs per story] */
import { quickSeasons } from './seasons.mjs';
const SEASONS = +process.argv[2] || 10,
  RUNS = +process.argv[3] || 3;
const L = quickSeasons();
const money = k => (k < 0 ? '-' : '') + '£' + (Math.abs(k) >= 1000 ? (Math.abs(k) / 1000).toFixed(1) + 'm' : Math.round(Math.abs(k)) + 'k');
let bad = 0;
for (const story of ['under', 'mid', 'giant'])
  for (let r = 0; r < RUNS; r++) {
    L.seedRng(1000 + r * 7 + story.length);
    const rows = L.moneyRun(story, SEASONS);
    console.log(`\n${story} run ${r + 1}`);
    console.log(' season  pos aim   cash end   lowest  weeks red  bailout  wages/limit   wish');
    for (const x of rows)
      console.log(
        `  ${String(x.s).padStart(2)}     ${String(x.pos).padStart(2)}  ${String(x.tgt).padStart(2)}   ${money(x.cash).padStart(8)}  ${money(x.low).padStart(8)}  ${String(x.red).padStart(5)}      ${x.bail ? 'yes' : ' - '}    ${money(x.wages).padStart(5)}/${money(x.cap).padEnd(6)} ${x.wish ? 'met' : 'missed'}`
      );
    const end = rows[rows.length - 1].cash;
    if (end < -500 || end > 60000) { bad++; console.log(`  !! money ${end < 0 ? 'drained away' : 'piled up'}: ${money(end)}`); }
  }
console.log(bad ? `\n${bad} run(s) out of bounds` : '\nall runs within bounds');
process.exitCode = bad ? 1 : 0;
