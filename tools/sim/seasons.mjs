/* A quick season runner for the club and league tests: our results come from team strength, like the other league
   games, instead of played matches; a plain manager trains, renews his best players within the board's rules, and
   buys and builds nothing. */
import { createSim } from './headless.mjs';
export function quickSeasons() {
  return createSim({
  extra: `
window.__lp.moneyRun = (story, seasons) => {
  G = newGame(story);
  setChampRival();
  G.story = story;
  G.div = DIVISION;
  G.board = { name: 'The chairman', job: '', wish: STORIES[story].wish };
  clubInit();
  clubStory(story);
  const out = [];
  for (let s = 0; s < seasons; s++) {
    let red = 0, low = G.club.cash;
    const watch = () => { if (G.club.cash < 0) red++; low = Math.min(low, G.club.cash); };
    while (G.pre > 0) { dayAction('train'); dayAction('train'); preOver(true); watch(); }
    const T = US();
    while (G.week < G.fix.length) {
      cupReady();
      dayAction('train');
      /* our cup tie as a quick result: same money as a played one */
      if (cupToday()) {
        const t = ourTie();
        autoPick(T, 'cup');
        cupQuick(t);
        const w = t.w === 0, me = t.h === 0;
        M = { score: [me ? t.gh : t.ga, me ? t.ga : t.gh], cards: [],
          so: t.ph != null ? { w: w ? 0 : 1, kicks: [me ? t.ph : t.pa, me ? t.pa : t.ph].map(n => Array(n).fill(1)) } : null };
        delete t.w;
        cupOver();
        M = null;
      } else dayAction('train');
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
    const lg = G.teams.map(X => ({ r: rating(X), lvl: X.lvl, n: X.squad.length, age: X.squad.reduce((a, p) => a + p.age, 0) / X.squad.length, gk: X.squad.filter(p => p.pos === 'GK').length, df: X.squad.filter(p => p.pos === 'DF').length, mf: X.squad.filter(p => p.pos === 'MF').length, fw: X.squad.filter(p => p.pos === 'FW').length }));
    out.push({ lg, sum: G.summer, s: G.season, pos, tgt, cash: G.club.cash, low, red, bail: G.club.bail === G.season,
      wages: wages(T), cap: G.club.wageCap, budget: G.club.budget, wish: ws && ws.ok, squad: T.squad.length, sup: G.club.sup });
    newSeason();
  }
  return out;
};`
});
}
