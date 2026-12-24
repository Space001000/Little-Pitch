/* ---------- minutes: who played how long, who grew from it, and who wants more games ---------- */
/* everyone who took part, with the minutes he got. m.on is when a substitute came on; off, when a man went off */
function playedList() {
  const end = Math.max(M.t, 1),
    mins = (m, off) => Math.round(90 * clamp((off - (m.on || 0)) / end, 0, 1)),
    row = (m, off) => ({
      p: m.p,
      ti: m.ti,
      gk: !!m.gk,
      cost: weekCost(m.fit0, m.fit, mins(m, off)),
      sl: m.sl,
      min: mins(m, off)
    });
  return [
    ...(M.subOff || []).map(s => row(s, s.off)),
    ...(M.sent || []).map(m => row(m, m.off)),
    ...M.ms.map(m => row(m, end))
  ];
}
/* what a match teaches, by the position he played */
const PLAY_STATS = {
  CB: ['tac', 'str'],
  FB: ['pac', 'tac'],
  DM: ['tac', 'pas'],
  CM: ['pas', 'sta'],
  AM: ['pas', 'drb'],
  W: ['pac', 'drb'],
  ST: ['sho', 'str']
};
/* fitness, form, games and growth, each by the minutes played */
function settleMinutes(won, lost) {
  const list = playedList(),
    grew = [];
  for (const { p, ti, gk, cost, sl, min } of list) {
    const f = min / 90,
      gl = M.scorers.filter(x => x.ti === ti && x.name === p.name).length,
      team = (won[ti] ? 0.2 : lost[ti] ? -0.2 : 0) - (gk ? M.score[1 - ti] * 0.08 : 0),
      perf = gl * 0.35 + team * f;
    /* the fallen talent: brilliant one week, invisible the next */
    const swing = p.ptype === 'fallen' ? 1.8 * perf + (R() - 0.5) * 0.7 * f : perf;
    p.form = clamp((p.form || 0) * (1 - 0.5 * f) + swing * (1.3 - p.ps.cnf), -1, 1);
    p.fit = Math.max(25, Math.round(p.fit - cost));
    p.apps++;
    p.mins = (p.mins || 0) + min;
    /* match minutes help young players grow */
    if (ti !== 0) continue;
    if (min >= HALF_MIN) backInPlace(p);
    const ks = gk ? ['ref', 'rch', 'hnd'] : PLAY_STATS[sl ? slotNP(sl) : p.np] || PLAY_STATS[p.np] || ['pas'];
    if (!gk && sl) learnSpot(p, slotNP(sl), f);
    for (const k of ks) grow(p, k, 0.18 * f * GR[p.pot[k]] * ageF(p.age) * (p.age <= 23 ? 1 : 0.4), grew);
  }
  M.grew = grew;
  M.learned = list.filter(x => x.ti === 0 && x.p.newNP).map(x => [x.p, x.p.newNP]);
  for (const [p] of M.learned) delete p.newNP;
  wantGames(new Map(list.filter(x => x.ti === 0).map(x => [x.p, x.min])));
}
function grewHTML() {
  const by = new Map(),
    ln = (M.learned || [])
      .map(([p, np]) => `<div class="res">🎓 <b>${esc(p.name)}</b> has learned to play ${SPOT_AT[np]}.</div>`)
      .join('');
  for (const [p, k] of M.grew || []) by.set(p, [...(by.get(p) || []), SN[k]]);
  return by.size
    ? `<div class="res">📈 Grew from playing: ${[...by].map(([p, ks]) => `<b>${esc(p.name)}</b> (${[...new Set(ks)].join(', ')})`).join(', ')}.</div>${ln}`
    : ln;
}

/* ----- a good player who hardly plays asks for games ----- */
/* p.out: matches in a row without a real part in them. p.ask: he has asked; got: matches of a half or more since,
   miss: matches he has been left out of since. A few more of those and he is unhappy */
const HALF_MIN = 40 /* a half, give or take the added time */,
  ASK_GOT = 2,
  ASK_MISS = 3;
const askAfter = p => (p.ps.ego > 0.7 ? 3 : p.ps.ego < 0.3 ? 5 : 4);
const unhappy = p => !!p.ask && p.ask.miss >= ASK_MISS;
/* good enough to expect games: better than at least three of the men picked ahead of him (a keeper: than the keeper) */
function expectsGames(p, xi) {
  if (p.lastYr || p.trial || p.age <= 18) return false;
  const gk = p.pos === 'GK',
    worse = xi.filter(q => (q.pos === 'GK') === gk && best(q) < best(p)).length;
  return worse >= (gk ? 1 : 3);
}
function wantGames(mins) {
  const T = US(),
    D = (M.disc2 = M.disc2 || []),
    xi = [...mins.keys()],
    asks = [];
  for (const p of T.squad) {
    const min = mins.get(p) || 0;
    /* a friendly keeps a man patient, but doesn't settle a promise */
    if (M.friendly) {
      if (min >= HALF_MIN) p.out = 0;
      continue;
    }
    if (min >= HALF_MIN) {
      p.out = 0;
      if (p.ask && ++p.ask.got >= ASK_GOT) {
        delete p.ask;
        p.form = clamp((p.form || 0) + 0.15, -1, 1);
        D.push(`🙂 ${nm(p)} is happy with the games he is getting.`);
      }
      continue;
    }
    /* injured or suspended: nobody's fault */
    if (p.inj > 0 || banned(p, M.comp)) continue;
    /* coming on late is better than nothing: it doesn't count against you */
    if (min > 0) continue;
    p.out = (p.out || 0) + 1;
    if (p.ask) {
      p.ask.miss++;
      if (unhappy(p)) p.form = Math.min(p.form || 0, Math.max(-0.6, (p.form || 0) - 0.15));
      if (p.ask.miss === ASK_MISS)
        D.push(
          `😠 ${nm(p)} is fed up with sitting out. He won't sign a new contract while it stays like this.`
        );
    } else if (p.out >= askAfter(p) && expectsGames(p, xi)) asks.push(p);
  }
  /* one at a time, and never more than two waiting for an answer */
  if (asks.length && T.squad.filter(p => p.ask).length < 2) {
    const p = asks.sort((a, b) => best(b) - best(a))[0];
    p.ask = { got: 0, miss: 0 };
    D.push(`🙋 ${nm(p)} came to see you. He has missed ${p.out} matches in a row and wants to play.`);
  }
}
/* for his card: what he wants, and how it is going */
const askNote = p =>
  !p.ask
    ? ''
    : unhappy(p)
      ? `He is unhappy about sitting out and won't sign a new contract. ${ASK_GOT - p.ask.got === 1 ? 'One more match' : 'Two matches'} of at least a half would settle it.`
      : `He has asked for more games. ${ASK_GOT - p.ask.got === 1 ? 'One more match' : 'Two matches'} of at least a half would settle it.`;
/* a new season starts with a clean slate */
function minutesNewSeason() {
  for (const T of G.teams)
    for (const p of T.squad) {
      delete p.ask;
      delete p.out;
      delete p.mins;
    }
}
