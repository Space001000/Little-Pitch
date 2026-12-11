function mkSquad(lvl) {
  const u = new Set(),
    s = [];
  [
    ['GK', 2],
    ['DF', 5],
    ['MF', 5],
    ['FW', 3]
  ].forEach(([r, n]) => {
    for (let i = 0; i < n; i++) s.push(mkPlayer(r, lvl, u));
  });
  s.forEach((p, i) => (p.num = i + 1));
  return s;
}
function autoPick(T) {
  const sl = FORM[T.tactic.form],
    pool = [...T.squad],
    xi = [];
  const ord = sl.map((s, i) => i).sort((a, b) => (sl[a][2] === 'GK' ? 0 : 1) - (sl[b][2] === 'GK' ? 0 : 1));
  for (const i of ord) {
    let bi = 0,
      bv = -1;
    pool.forEach((p, j) => {
      const v = ovr(p, sl[i][2]) * (0.55 + (0.45 * p.fit) / 100);
      if (v > bv) {
        bv = v;
        bi = j;
      }
    });
    xi[i] = pool.splice(bi, 1)[0];
  }
  T.squad = [...xi, ...pool];
}
const rating = T => {
  const sl = FORM[T.tactic.form];
  return T.squad.slice(0, 11).reduce((a, p, i) => a + ovr(p, sl[i][2]), 0) / 11;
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
/* TEMPORARY test player: a superstar on the bench of every new club, to see how much stats matter.
   Built without the random generator so seeded matches stay the same. Remove when done testing. */
function testStar() {
  return {
    id: 'teststar',
    first: 'Teo',
    name: 'Galáctico',
    pos: 'FW',
    pac: 99,
    sho: 99,
    pas: 99,
    tac: 99,
    sta: 99,
    drb: 99,
    str: 99,
    gk: 20,
    fit: 100,
    goals: 0,
    apps: 0,
    skin: SKIN[1],
    hair: HAIR[0],
    tall: 1,
    aw: 1,
    wr: 1.15,
    agg: 0.5,
    ps: { wr: 1, cmp: 1, tmp: 0.3, ego: 0.5, cnf: 1, pro: 1, ldr: 0.6 },
    tr: [],
    cele: CELE[0][0],
    sup: null,
    form: 0,
    hl: { bang: 0, head: 0, tip: 0, big: 0 }
  };
}
function newGame() {
  const lv = [46, ...shuffle([42, 45, 48, 50, 52, 54, 57])];
  const teams = CLUBS.map((c, i) => {
    const sty = pick(Object.keys(STYLES));
    const T = {
      ...c,
      lvl: lv[i],
      squad: mkSquad(lv[i]),
      tactic: { form: pick(Object.keys(FORM)), style: sty, ment: 1 },
      fam: { short: 20, direct: 20, wing: 20, shoot: 20 },
      row: blankRow()
    };
    if (i === 0) {
      T.tactic = { form: '4-4-2', style: 'short', ment: 1 };
      T.fam = { short: 15, direct: 15, wing: 15, shoot: 15 };
    } else T.fam[sty] = Math.round(35 + lv[i] * 0.6);
    autoPick(T);
    if (i === 0) T.squad.push(testStar());
    return T;
  });
  return { v: 1, season: 1, week: 0, teams, fix: roundRobin(8), trained: null, last: null, history: [] };
}
let G;
try {
  G = JSON.parse(localStorage.getItem(KEY));
} catch (e) {}
if (!G || G.v !== 1) G = newGame();
for (const T of G.teams) for (const p of T.squad) persona(p);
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
