/* Ten seasons of club money, fast: our results come from team strength (like the other league games) instead of
   played matches, and a plain manager renews his best players within the board's rules and builds nothing.
   It checks that money neither drains away nor piles up, for each founding story.
   node tools/sim/money.mjs [seasons] [runs per story] */
import { createSim } from './headless.mjs';
const SEASONS = +process.argv[2] || 10,
  RUNS = +process.argv[3] || 3;
const L = createSim({
  extra: `
window.__lp.moneyRun = (story, seasons) => {
  G = newGame(story);
  setChampRival();
  G.story = story;
  G.div = DIVISION;
  G.board = { name: 'The chairman', job: '', wish: STORIES[story].wish };
  clubInit();
  G.club.cash = STORIES[story].cash;
  if (story === 'giant') G.club.wageCap = Math.ceil((wages(US()) * 1.02) / 5) * 5;
  const out = [];
  for (let s = 0; s < seasons; s++) {
    let red = 0, low = G.club.cash;
    const watch = () => { if (G.club.cash < 0) red++; low = Math.min(low, G.club.cash); };
    while (G.pre > 0) { dayAction('train'); dayAction('train'); preOver(true); watch(); }
    const T = US();
    while (G.week < G.fix.length) {
      dayAction('train'); dayAction('train');
      let home = false, opp = null, us = 0, th = 0;
      for (const [x, y] of G.fix[G.week]) {
        autoPick(G.teams[x]); autoPick(G.teams[y]);
        const rx = rating(G.teams[x]), ry = rating(G.teams[y]),
          gx = poisson(1.3 * Math.pow(rx / ry, 2.4) * 1.1), gy = poisson(1.3 * Math.pow(ry / rx, 2.4));
        record(x, y, gx, gy);
        if (x === 0) { home = true; opp = G.teams[y]; us = gx; th = gy; }
        if (y === 0) { opp = G.teams[x]; us = gy; th = gx; }
      }
      G.week++;
      weekOver();
      clubWeek(home, us, th, opp);
      watch();
      /* contract talks: the best players first, two years, as the board allows */
      if (G.week === G.fix.length - 2)
        for (const p of [...T.squad].filter(p => p.con <= 1 && !p.renew).sort((a, b) => best(b) - best(a)))
          if (!renewBlock(p, 2)) renew(p, 2); else if (!renewBlock(p, 1)) renew(p, 1);
    }
    const pos = table().findIndex(x => x.i === 0) + 1, tgt = G.club.target, ws = wishState();
    clubSeasonEnd(pos);
    out.push({ s: G.season, pos, tgt, cash: G.club.cash, low, red, bail: G.club.bail === G.season,
      wages: wages(T), cap: G.club.wageCap, budget: G.club.budget, wish: ws && ws.ok, squad: T.squad.length, sup: G.club.sup });
    newSeason();
  }
  return out;
};`
});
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
