/* Ten seasons of the league's own life: players retire, clubs release, bring up youngsters and sign.
   Checks that clubs stay near their level, ages stay steady and squads keep a sensible shape.
   node tools/sim/league.mjs [seasons] [runs] */
import { quickSeasons } from './seasons.mjs';
const SEASONS = +process.argv[2] || 10,
  RUNS = +process.argv[3] || 3;
const L = quickSeasons();
const f1 = x => x.toFixed(1);
let bad = 0;
for (let r = 0; r < RUNS; r++) {
  L.seedRng(2000 + r * 13);
  const rows = L.moneyRun('mid', SEASONS);
  console.log(`\nrun ${r + 1}: other clubs at the end of each season`);
  console.log(' season  rating low/avg/high  off aim    avg age  squad min/max  retired  signed  youth  released');
  for (const x of rows) {
    const ai = x.lg.slice(1),
      rs = ai.map(c => c.r),
      off = ai.reduce((a, c) => a + Math.abs(c.r - c.lvl - 10), 0) / ai.length,
      age = ai.reduce((a, c) => a + c.age, 0) / ai.length,
      n = ai.map(c => c.n),
      s = x.sum || { ret: [], moves: [], youth: [], rel: [] };
    console.log(
      `  ${String(x.s).padStart(2)}     ${f1(Math.min(...rs))}/${f1(rs.reduce((a, b) => a + b) / rs.length)}/${f1(Math.max(...rs))}      ${f1(off).padStart(4)}     ${f1(age)}      ${Math.min(...n)}/${Math.max(...n)}         ${String(s.ret.length).padStart(2)}      ${String(s.moves.length).padStart(2)}     ${String(s.youth.length).padStart(2)}     ${String(s.rel.length).padStart(2)}`
    );
    const bads = ai.filter(c => !(c.gk >= 2 && c.df >= 4 && c.mf >= 4 && c.fw >= 2 && c.n >= 15 && c.n <= 22)); if (bads.length) console.log('   ', JSON.stringify(bads));
    const shape = ai.every(c => c.gk >= 2 && c.df >= 4 && c.mf >= 4 && c.fw >= 2 && c.n >= 15 && c.n <= 22);
    if (!shape || off > 4 || age < 22 || age > 30) {
      bad++;
      console.log(`  !! ${!shape ? 'a squad lost its shape' : off > 4 ? 'clubs drifted from their level' : 'ages drifted'}`);
    }
  }
}
console.log(bad ? `\n${bad} season(s) out of bounds` : '\nall seasons within bounds');
process.exitCode = bad ? 1 : 0;
