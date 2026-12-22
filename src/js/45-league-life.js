/* ---------- the league over the summer: players retire, clubs let players go, bring up youngsters and sign ---------- */
/* from 33 the chance of stopping rises each year; keepers go on a little longer */
const retireChance = p => clamp((p.age - (p.pos === 'GK' ? 34 : 32)) * 0.24, 0, 0.95);
/* the shape every club keeps: two keepers, and enough in each line */
const LINE_MIN = { GK: 2, DF: 5, MF: 5, FW: 3 },
  SQ_MIN = 15,
  SQ_MAX = 20,
  /* a club's squad rating sits about this far above the level it was built at; that's what it aims to stay near */
  AIM_OFF = 10,
  aimOf = X => X.lvl + AIM_OFF;
/* how much a club still wants a player: his rating, less for the years catching up with him */
const keepScore = p => best(p) - Math.max(0, p.age - 29) * 2.5 + (p.age <= 20 ? 4 : 0);
const lineOf = p => p.pos;
/* a player the club can spare without a line going short */
const spare = (X, p) => X.squad.filter(o => o.pos === p.pos).length > LINE_MIN[p.pos];

function summerSign(X, p, from, news, how) {
  p.num = Math.max(0, ...X.squad.map(q => q.num || 0)) + 1;
  p.wage = fairWage(p);
  p.con = 2 + Math.floor(hashN(p.id + 'sc') * 2);
  p.list = false;
  delete p.relFrom;
  X.squad.push(p);
  news.moves.push({ p: nm(p), to: X.name, from, how });
}

function leagueSummer() {
  /* a new season wipes the slate: bookings and bans don't carry over */
  for (const X of G.teams)
    for (const p of X.squad) {
      delete p.yc;
      delete p.ban;
      delete p.cyc;
      delete p.cban;
    }
  const us = US(),
    news = { s: G.season, ret: [], last: [], moves: [], youth: [], rel: [] },
    pool = [],
    used = new Set(G.teams.flatMap(T => T.squad.map(p => p.name)));
  /* our players who told us last summer that it would be their last season */
  const going = us.squad.filter(p => p.lastYr);
  const xi0 = us.squad.slice(0, 11);
  us.squad = us.squad.filter(p => !p.lastYr);
  keepXI(us, xi0);
  for (const p of going)
    news.ret.push({ p: nm(p), club: us.name, ours: true, legend: p.ptype === 'legend', apps: p.apps });
  /* and those who decide now that this coming season is their last */
  for (const p of us.squad)
    if (R() < retireChance(p)) {
      p.lastYr = G.season;
      news.last.push(nm(p));
    }
  G.teams.forEach((X, i) => {
    if (!i) return;
    /* retirements */
    for (const p of [...X.squad])
      if (R() < retireChance(p)) {
        X.squad = X.squad.filter(q => q !== p);
        news.ret.push({ p: nm(p), club: X.name });
      }
    /* let go: the one or two they want least, while the squad stays big enough */
    const n = X.squad.length > SQ_MIN ? 1 + (R() < 0.5 ? 1 : 0) : 0;
    for (let k = 0; k < n; k++) {
      const p = [...X.squad].filter(q => spare(X, q)).sort((a, b) => keepScore(a) - keepScore(b))[0];
      if (!p || X.squad.length <= SQ_MIN - 2) break;
      X.squad = X.squad.filter(q => q !== p);
      p.relFrom = X.name;
      pool.push(p);
      news.rel.push({ p: nm(p), club: X.name });
    }
  });
  G.teams.forEach((X, i) => {
    if (!i) return;
    /* one or two youngsters from their own academy; now and then a real prospect */
    for (let k = 1 + (R() < 0.4 ? 1 : 0); k > 0 && X.squad.length < SQ_MAX; k--) {
      const ln = ['GK', 'DF', 'MF', 'FW'].sort(
        (a, b) =>
          X.squad.filter(p => p.pos === a).length / LINE_MIN[a] -
          X.squad.filter(p => p.pos === b).length / LINE_MIN[b]
      )[0];
      const p = shapeTo(mkPlayer(ln, X.lvl - 10 + ri(-3, 3), used, wantNP(X, ln)), X.kind);
      persona(p);
      p.age = ri(17, 18);
      if (R() < 0.15) {
        const ks = shuffle(STATS.filter(k => !GK_STATS.includes(k))).slice(0, 2);
        for (const s of ks) p.pot[s] = R() < 0.4 ? 'SS' : 'S';
        markProdigy(p);
      }
      p.wage = fairWage(p);
      p.con = 3;
      p.num = Math.max(0, ...X.squad.map(q => q.num || 0)) + 1;
      X.squad.push(p);
      news.youth.push({ p: nm(p), club: X.name, prod: p.ptype === 'prod' });
    }
  });
  /* now and then a bigger club takes the best player from a smaller one */
  if (R() < 0.45) {
    const ai = G.teams.slice(1),
      buyer = [...ai].sort((a, b) => b.lvl - a.lvl)[ri(0, 2)],
      sellers = ai.filter(X => X.lvl < buyer.lvl - 3 && X.squad.length > SQ_MIN);
    if (sellers.length) {
      const S = sellers[ri(0, sellers.length - 1)],
        p = [...S.squad]
          .filter(q => q.pos !== 'GK' && q.age <= 29 && spare(S, q))
          .sort((a, b) => best(b) - best(a))[0];
      if (p) {
        S.squad = S.squad.filter(q => q !== p);
        summerSign(buyer, p, S.name, news, 'fee');
      }
    }
  }
  /* fill gaps: free agents released elsewhere if they're good enough, otherwise a player from outside the league.
     A club that has fallen below its level signs someone better */
  G.teams.forEach((X, i) => {
    if (!i) return;
    let guard = 0;
    const short = () =>
      ['GK', 'DF', 'MF', 'FW'].find(k => X.squad.filter(p => p.pos === k).length < LINE_MIN[k]) ||
      (X.squad.length < SQ_MIN ? pick(['DF', 'MF', 'FW']) : null);
    let ln;
    while ((ln = short()) && guard++ < 10) {
      const k = pool
        .filter(p => p.pos === ln && p.relFrom !== X.name && best(p) >= X.lvl - 8)
        .sort((a, b) => best(b) - best(a))[0];
      if (k) {
        pool.splice(pool.indexOf(k), 1);
        summerSign(X, k, k.relFrom, news, 'free');
      } else {
        const p = shapeTo(mkPlayer(ln, X.lvl - 2 + ri(-3, 3), used, wantNP(X, ln)), X.kind);
        persona(p);
        p.age = ri(21, 29);
        summerSign(X, p, null, news, 'new');
      }
    }
    /* fallen below its level: a better player from outside the league */
    for (let k = 0; k < 2 && rating(X) < aimOf(X) - 2 && X.squad.length < SQ_MAX; k++) {
      const kl = pick(['DF', 'MF', 'FW']),
        p = shapeTo(mkPlayer(kl, X.lvl + ri(4, 9), used, wantNP(X, kl)), X.kind);
      persona(p);
      p.age = ri(23, 29);
      summerSign(X, p, null, news, 'new');
    }
    /* grown above it: a club higher up comes for its best player */
    for (let k = 0; k < 2 && rating(X) > aimOf(X) + 1.5 && X.squad.length > SQ_MIN && R() < 0.75; k++) {
      const p = [...X.squad]
        .filter(q => q.pos !== 'GK' && q.age <= 30 && spare(X, q))
        .sort((a, b) => best(b) - best(a))[0];
      if (!p) break;
      X.squad = X.squad.filter(q => q !== p);
      news.moves.push({ p: nm(p), to: null, from: X.name, how: 'up' });
    }
    autoPick(X);
  });
  /* who's left over goes on the market as a free agent this summer */
  G.released = { s: G.season, list: pool };
  G.summer = news;
  return news;
}

/* the summer news, as a card at the start of pre-season */
function summerHTML(n) {
  const li = (a, f) => a.map(f).join('');
  const ours = n.ret.filter(r => r.ours),
    theirs = n.ret.filter(r => !r.ours),
    moves = n.moves.filter(m => m.how !== 'new'),
    newc = n.moves.filter(m => m.how === 'new'),
    prods = n.youth.filter(y => y.prod);
  return `<h2 style="text-align:center">Over the summer</h2>
 ${ours.length ? `<h3>Retired from ${esc(US().name)}</h3>${li(ours, r => `<div class="res">${r.legend ? '🏅 ' : ''}<b>${esc(r.p)}</b> has hung up his boots${r.apps ? ` after ${r.apps} games for the club` : ''}.</div>`)}` : ''}
 ${n.last.length ? `<div class="res">${n.last.map(esc).join(', ')} ${n.last.length > 1 ? 'have' : 'has'} told you this season will be ${n.last.length > 1 ? 'their' : 'his'} last.</div>` : ''}
 ${moves.length ? `<h3>Signings</h3>${li(moves, m => (m.how === 'up' ? `<div class="rowl"><span><b>${esc(m.p)}</b> leaves ${esc(m.from)}</span><span>for a club higher up</span></div>` : `<div class="rowl"><span><b>${esc(m.p)}</b> to ${esc(m.to)}</span><span>${m.how === 'fee' ? `from ${esc(m.from)}, for a fee` : `free, released by ${esc(m.from)}`}</span></div>`))}` : ''}
 ${(n.mgr || []).length ? `<h3>Managers</h3>${li(n.mgr, m => `<div class="rowl"><span>${esc(m.club)} ${m.sack ? 'have sacked' : 'say goodbye to'} ${esc(m.old)}</span><span><b>${esc(m.n)}</b> takes over</span></div>`)}` : ''}
 ${newc.length ? `<p class="note">${newc.length} more player${newc.length > 1 ? 's' : ''} joined clubs from outside the league.</p>` : ''}
 ${theirs.length ? `<h3>Retired</h3><p class="note">${theirs.map(r => `${esc(r.p)} (${esc(r.club)})`).join(', ')}</p>` : ''}
 ${n.rel.length ? `<h3>Released</h3><p class="note">${n.rel.map(r => `${esc(r.p)} (${esc(r.club)})`).join(', ')}. Some of them are on the market now.</p>` : ''}
 ${n.youth.length ? `<h3>Coming through</h3><p class="note">${n.youth.length} youngsters came up from the clubs' academies.${prods.length ? ` People are talking about ${prods.map(y => `${esc(y.p)} at ${esc(y.club)}`).join(' and ')}.` : ''}</p>` : ''}
 <button class="go" id="sumX">On to pre-season</button>`;
}
