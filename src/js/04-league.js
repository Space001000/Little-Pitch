/* the men the squad was built around are a bit better than the bench */
const SQ_FIRST = 1,
  SQ_BENCH = -5;
/* fifteen players whose eleven fits this formation, shaped to the club's kind of football; the bench is random */
function mkSquad(lvl, form, kind) {
  const u = new Set(),
    s = [];
  [
    ['GK', 2],
    ['DF', 5],
    ['MF', 5],
    ['FW', 3]
  ].forEach(([r, n]) => {
    const nps = r === 'GK' ? [] : npsOf(form, r);
    for (let i = 0; i < n; i++)
      s.push(
        shapeTo(mkPlayer(r, lvl + (r === 'GK' ? 0 : i < nps.length ? SQ_FIRST : SQ_BENCH), u, nps[i]), kind)
      );
  });
  s.forEach((p, i) => (p.num = i + 1));
  return s;
}
/* suspended for this competition: 'lg' the league, 'cup' the cup; bans don't count in friendlies ('fr') */
const banned = (p, comp) => (comp === 'cup' ? p.cban > 0 : comp !== 'fr' && p.ban > 0);
/* fit to play: not injured, not suspended */
function avail(p, comp = 'lg') {
  return !(p.inj > 0) && !banned(p, comp);
}
function autoPick(T, comp = 'lg') {
  const sl = FORM[T.tactic.form],
    pool = [...T.squad],
    xi = [];
  const ord = sl.map((s, i) => i).sort((a, b) => (sl[a][2] === 'GK' ? 0 : 1) - (sl[b][2] === 'GK' ? 0 : 1)),
    worth = (p, s) =>
      rateAt(p, s) * (1 + 2 * comfAt(p, s)) * (0.55 + (0.45 * p.fit) / 100) -
      (avail(p, comp) ? 0 : 1000) -
      /* a keeper outfield, or an outfield player in goal, only when there is nobody else */
      ((p.pos === 'GK') === (s[2] === 'GK') ? 0 : 300);
  for (const i of ord) {
    let bi = 0,
      bv = -Infinity;
    pool.forEach((p, j) => {
      const v = worth(p, sl[i]);
      if (v > bv) {
        bv = v;
        bi = j;
      }
    });
    xi[i] = pool.splice(bi, 1)[0];
  }
  /* filling one place at a time can leave two men in each other's position: swap while that makes a better eleven */
  for (let again = true, n = 0; again && n < 6; n++) {
    again = false;
    for (let i = 0; i < 11; i++) {
      for (let k = i + 1; k < 11; k++)
        if (worth(xi[i], sl[k]) + worth(xi[k], sl[i]) > worth(xi[i], sl[i]) + worth(xi[k], sl[k]) + 0.01) {
          [xi[i], xi[k]] = [xi[k], xi[i]];
          again = true;
        }
      for (let k = 0; k < pool.length; k++)
        if (worth(pool[k], sl[i]) > worth(xi[i], sl[i]) + 0.01) {
          [xi[i], pool[k]] = [pool[k], xi[i]];
          again = true;
        }
    }
  }
  /* the bench: the best fit player of each line first, then the rest */
  const ok = p => (avail(p, comp) ? ovrNP(p, p.np) : 0),
    bench = [];
  for (const r of ['GK', 'DF', 'MF', 'FW']) {
    const c = pool.filter(p => p.pos === r).sort((a, b) => ok(b) - ok(a))[0];
    if (c) bench.push(pool.splice(pool.indexOf(c), 1)[0]);
  }
  T.squad = [...xi, ...bench, ...pool.sort((a, b) => ok(b) - ok(a))];
}
/* someone joined or left: our own line-up stays as it was set. Only the places of players who left are
   filled, each by the best fit from the bench; anyone new starts on the bench */
function keepXI(T, xi0) {
  const sl = FORM[T.tactic.form],
    xi = xi0.map(p => (T.squad.includes(p) ? p : null)),
    rest = T.squad.filter(p => !xi.includes(p));
  xi.forEach((p, i) => {
    if (p || !rest.length) return;
    const fit = q =>
      rateAt(q, sl[i]) * (1 + 2 * comfAt(q, sl[i])) * (0.55 + (0.45 * q.fit) / 100) - (avail(q) ? 0 : 1000);
    const q = [...rest].sort((a, b) => fit(b) - fit(a))[0];
    xi[i] = q;
    rest.splice(rest.indexOf(q), 1);
  });
  T.squad = [...xi.filter(Boolean), ...rest];
}
const rating = T => {
  const sl = FORM[T.tactic.form];
  return T.squad.slice(0, 11).reduce((a, p, i) => a + rateAt(p, sl[i]), 0) / 11;
};
function roundRobin(n) {
  const ids = shuffle([...Array(n).keys()]),
    rs = [];
  for (let r = 0; r < n - 1; r++) {
    const pr = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i],
        b = ids[n - 1 - i];
      pr.push(r % 2 ? [b, a] : [a, b]);
    }
    rs.push(pr);
    ids.splice(1, 0, ids.pop());
  }
  return rs.concat(rs.map(r => r.map(([a, b]) => [b, a])));
}
const blankRow = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
/* where a new club starts: how strong the squad is, the money, and what the board hopes for */
const STORIES = {
  under: {
    n: 'Underdogs',
    lvl: 44,
    cash: 2600,
    stars: 2,
    d: 'Bottom of the league last season. A young squad and a small crowd, with a little money put aside.',
    wish: 'youth'
  },
  mid: {
    n: 'Mid-table',
    lvl: 50,
    cash: 2000,
    stars: 3,
    d: 'Somewhere between fifth and seventh for years now. A settled squad, and a board that would like to see some progress.',
    wish: 'crowd'
  },
  giant: {
    n: 'Fallen giants',
    lvl: 57,
    cash: 1800,
    stars: 4,
    d: 'Champions not long ago. Most of that side is still here, older now and on big contracts.',
    wish: 'books'
  }
};
function newGame(story = 'mid') {
  NAMES_USED.clear();
  const lv = [STORIES[story].lvl, ...shuffle([44, 46, 48, 50, 52, 54, 56])];
  let prev = null;
  const teams = CLUBS.map((c, i) => {
    const T = { ...c, ...buildClub(lv[i], i === 0 ? story : storyOfLvl(lv[i]), i === 0), row: blankRow() };
    if (i === 0) prev = inherit(T, story);
    return T;
  });
  /* never two of the top three sitting deep: the strongest of them plays something else */
  for (let n = 0; n < 12 && twoDeep(teams); n++) {
    const T = teams
      .filter((X, i) => i && X.tactic.style === 'counter')
      .sort((a, b) => rating(b) - rating(a))[0];
    Object.assign(T, buildClub(T.lvl, storyOfLvl(T.lvl)));
  }
  return {
    v: 1,
    am: 1,
    season: 1,
    week: 0,
    day: 0,
    dayLog: [],
    teams,
    fix: roundRobin(8),
    last: null,
    history: [],
    prev
  };
}
let G;
try {
  G = JSON.parse(localStorage.getItem(KEY));
} catch (e) {}
/* no save yet: the first visit, so the club-founding screens open */
const FRESH = !G || G.v !== 1;
if (FRESH) G = newGame();
if (G.day == null) {
  G.day = 0;
  G.dayLog = [];
}
/* the temporary test superstar is gone: drop him from old saves */
for (const T of G.teams) {
  const had = T.squad.some(p => p.id === 'teststar');
  T.squad = T.squad.filter(p => p.id !== 'teststar');
  if (had) autoPick(T);
}
for (const T of G.teams) for (const p of T.squad) persona(p);
if (!G.am) {
  G.am = 1;
  for (const T of [...G.teams, ...(G.ext || [])]) findAMs(T.squad);
  if (G.mkt) {
    findAMs(G.mkt.list.filter(e => e.p).map(e => e.p));
    if (G.mkt.tip && G.mkt.tip.need === 'FW') G.mkt.tip.need = 'ST';
  }
}
namesInUse();
/* older saves: the Counter style didn't exist yet */
for (const T of G.teams) if (T.fam && T.fam.counter == null) T.fam.counter = 25;
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(G));
  } catch (e) {}
};
const US = () => G.teams[0];
function poisson(l) {
  let L = Math.exp(-l),
    k = 0,
    p = 1;
  do {
    k++;
    p *= R();
  } while (p > L);
  return k - 1;
}
function record(a, b, ga, gb) {
  logResult(a, b, ga, gb);
  const A = G.teams[a].row,
    B = G.teams[b].row;
  A.p++;
  B.p++;
  A.gf += ga;
  A.ga += gb;
  B.gf += gb;
  B.ga += ga;
  if (ga > gb) {
    A.w++;
    B.l++;
    A.pts += 3;
  } else if (gb > ga) {
    B.w++;
    A.l++;
    B.pts += 3;
  } else {
    A.d++;
    B.d++;
    A.pts++;
    B.pts++;
  }
}
const table = () =>
  G.teams
    .map((t, i) => ({ t, i }))
    .sort(
      (x, y) =>
        y.t.row.pts - x.t.row.pts ||
        y.t.row.gf - y.t.row.ga - (x.t.row.gf - x.t.row.ga) ||
        y.t.row.gf - x.t.row.gf
    );
const myFixture = () => G.fix[G.week].find(f => f.includes(0));
