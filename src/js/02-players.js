let uidN = Date.now() % 100000;
const uid = () => 'p' + uidN++;
const ovr = (p, r) =>
  Math.round(
    r === 'GK'
      ? 0.3 * p.ref + 0.3 * p.rch + 0.25 * p.hnd + 0.15 * p.dis
      : r === 'DF'
        ? 0.37 * p.tac + 0.15 * p.str + 0.15 * p.pac + 0.18 * p.pas + 0.15 * p.sta
        : r === 'MF'
          ? 0.34 * p.pas + 0.14 * p.drb + 0.12 * p.tac + 0.15 * p.sho + 0.15 * p.sta + 0.1 * p.pac
          : 0.42 * p.sho + 0.22 * p.pac + 0.18 * p.drb + 0.1 * p.pas + 0.08 * p.str
  );
/* rating in a natural position: what that spot actually asks for */
const NP_W = {
  CB: { tac: 0.4, str: 0.26, pac: 0.12, pas: 0.12, sta: 0.1 },
  FB: { tac: 0.3, pac: 0.25, sta: 0.2, pas: 0.15, drb: 0.1 },
  DM: { tac: 0.3, pas: 0.3, sta: 0.2, str: 0.1, pac: 0.1 },
  CM: { pas: 0.35, sta: 0.15, drb: 0.1, tec: 0.1, tac: 0.1, sho: 0.1, pac: 0.1 },
  AM: { pas: 0.28, drb: 0.2, sho: 0.22, tec: 0.2, pac: 0.05, sta: 0.05 },
  W: { pac: 0.28, drb: 0.25, tec: 0.12, sho: 0.13, pas: 0.1, sta: 0.12 },
  ST: { sho: 0.42, pac: 0.2, drb: 0.12, str: 0.12, tec: 0.07, pas: 0.07 }
};
const ovrNP = (p, np) => {
  const w = NP_W[np];
  if (!w) return ovr(p, 'GK');
  let s = 0;
  for (const k in w) s += w[k] * p[k];
  return Math.round(s);
};
/* rating in a formation slot (a number 10 counts as AM) */
const rateAt = (p, s) => ovrNP(p, slotNP(s));
/* strong foot: R, L or B (both) */
const footOf = k => (x => (x < 0.72 ? 'R' : x < 0.94 ? 'L' : 'B'))(hashN(k + 'ft'));
const FOOT_NAME = { R: 'Right foot', L: 'Left foot', B: 'Both feet' };
/* is his strong foot the inside one at this y? (a right-footer on the left, a left-footer on the right) */
const footIn = (p, y, ti) => {
  if (p.ft === 'B') return true;
  const left = y < PH / 2 === dir(ti) > 0;
  return left ? p.ft !== 'L' : p.ft === 'L';
};

/* ---------- natural positions: what a player really is, beyond GK/DF/MF/FW ---------- */
const NP_NAME = {
  GK: 'Goalkeeper',
  CB: 'Centre-back',
  FB: 'Full-back',
  DM: 'Defensive mid',
  CM: 'Central mid',
  AM: 'Attacking mid',
  W: 'Winger',
  ST: 'Striker'
};
/* the natural position a formation slot asks for */
function slotNP(s) {
  const r = s[2],
    w = Math.abs(s[1] - 0.5);
  if (r === 'GK') return 'GK';
  if (r === 'DF') return w > 0.25 ? 'FB' : 'CB';
  if (s[3] === 'DM') return 'DM';
  if (s[3] === 'AM') return 'AM';
  if (r === 'MF') return w > 0.3 ? 'W' : s[0] < 0.39 ? 'DM' : 'CM';
  return w > 0.25 ? 'W' : 'ST';
}
const NP_NEAR = {
  CB: ['FB', 'DM'],
  FB: ['CB', 'W'],
  DM: ['CB', 'CM'],
  CM: ['DM', 'AM', 'W'],
  AM: ['CM', 'W', 'ST'],
  W: ['FB', 'CM', 'AM', 'ST'],
  ST: ['W', 'AM'],
  GK: []
};
/* the groups the lists filter and count by, from the natural position. p.pos is only the line he was made for */
const GROUPS = { GK: ['GK'], DF: ['CB', 'FB'], MF: ['DM', 'CM', 'AM'], W: ['W'], ST: ['ST'] };
const GROUP_N = {
  GK: ['keeper', 'keepers'],
  DF: ['defender', 'defenders'],
  MF: ['midfielder', 'midfielders'],
  W: ['winger', 'wingers'],
  ST: ['striker', 'strikers']
};
const inGroup = (p, g) => g === 'all' || (GROUPS[g] || []).includes(p.np);
const groupBtns = (attr, on) =>
  ['all', ...Object.keys(GROUPS)]
    .map(f => `<button data-${attr}="${f}" aria-pressed="${on === f}">${f === 'all' ? 'All' : f}</button>`)
    .join('');
/* 'a winger', 'an attacking mid' */
const aNP = np => (np === 'AM' ? 'an ' : 'a ') + NP_NAME[np].toLowerCase();
/* saves from before attacking mids: central mids who are clearly better there become one, and stay a central mid too */
function findAMs(l) {
  for (const p of l)
    if (p.np === 'CM' && !p.np2 && ovrNP(p, 'AM') >= ovrNP(p, 'CM') + 3) {
      p.np = 'AM';
      p.np2 = 'CM';
      if (p.lrn) delete p.lrn.AM;
    }
}
/* 1 natural, 0.5 a neighbouring position, 0 out of position */
const npFit = (np, s) => {
  const want = slotNP(s);
  return np === want ? 1 : (NP_NEAR[np] || []).includes(want) ? 0.5 : 0;
};
/* comfort: a small edge in his own position, a clear handicap out of it */
const comfort = f => (f === 1 ? 0.03 : f === 0.5 ? 0 : -0.06);
/* the same for a player: his own position, or the one he played before it (p.np2) */
const fitAt = (p, s) => (p.np2 ? Math.max(npFit(p.np, s), npFit(p.np2, s)) : npFit(p.np, s));
/* a position he is learning feels better with every match he plays there */
function comfAt(p, s) {
  const c = comfort(fitAt(p, s)),
    at = slotNP(s),
    done = p.lrn && p.lrn[at];
  return done ? c + (0.03 - c) * clamp(done / lrnNeed(p, at), 0, 1) : Math.min(c, 0.03);
}
/* his rating in a spot with the cost of being out of position in it: the number shown, so spots can be compared */
const showAt = (p, s) => Math.round((rateAt(p, s) * (1 + 2 * comfAt(p, s))) / 1.06);
/* old saves: read a natural position off the stats, without touching them */
function npFromStats(p) {
  if (p.pos === 'GK') return 'GK';
  if (p.pos === 'DF') return p.pac + p.sta > p.tac + p.str + 4 ? 'FB' : 'CB';
  if (p.pos === 'MF') {
    const sc = { W: p.pac + p.drb - 6, DM: p.tac + p.str - 4, CM: p.pas + p.sta };
    return Object.keys(sc).reduce((a, k) => (sc[k] > sc[a] ? k : a), 'CM');
  }
  return p.pac + p.drb > p.sho + p.str + 6 ? 'W' : 'ST';
}

/* ---------- growth: age and a hidden growth grade per stat (used by training in 41-week.js) ---------- */
/* keepers: reflexes, reach, handling (catch or spill) and distribution (passing and kicking) */
const GK_STATS = ['ref', 'rch', 'hnd', 'dis'];
const STATS = ['pac', 'sho', 'pas', 'tac', 'drb', 'tec', 'str', 'sta', ...GK_STATS];
/* technique: touch, tricks, bend. From the ball-playing stats plus a personal bit of its own (no random draw) */
const TEC_NP = { GK: -15, CB: -8, FB: -2, DM: 0, CM: 4, AM: 8, W: 7, ST: 3 };
const tecFrom = (p, k) =>
  clamp(
    Math.round(
      0.4 * p.drb + 0.3 * p.pas + 0.15 * p.sho + 8 + (hashN(k + 'tec') - 0.5) * 36 + (TEC_NP[p.np] || 0)
    ),
    10,
    95
  );
const tecOf = p => p.tec ?? (p.drb + p.pas) / 2;
/* the stats that matter for this player: outfielders don't show keeper stats */
/* the outfield stats a keeper still uses: getting to the ball, challenges, and lasting the match */
const GK_OUT = ['pac', 'str', 'sta'];
const statsOf = p => (p.pos === 'GK' ? [...GK_STATS, ...GK_OUT] : STATS.filter(k => !GK_STATS.includes(k)));
/* a keeper passes and kicks with his distribution */
const pasOf = m => (m.gk && m.p.dis != null ? m.p.dis : m.p.pas);
/* growth grades: how fast a stat grows in training. B is average */
const GRADES = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const GR = { D: 0.4, C: 0.7, B: 1, A: 1.35, S: 1.8, SS: 2.3, SSS: 3 };
const GRADE_W = [10, 30, 39.7, 14, 5, 1.2, 0.12];
const gradeOf = u => {
  let x = u * GRADE_W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < GRADES.length; i++) if ((x -= GRADE_W[i]) < 0) return GRADES[i];
  return 'B';
};
const rollGrade = () => {
  let x = R() * GRADE_W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < GRADES.length; i++) if ((x -= GRADE_W[i]) < 0) return GRADES[i];
  return 'B';
};
/* how a grade reads before it is known: one word group per tier */
const hintTier = g => (GR[g] >= 1.8 ? 0 : g === 'A' ? 1 : g === 'B' ? 2 : 3);
const gradeHint = g =>
  ['picks it up fast', 'a good learner', 'steady progress', 'a slow learner'][hintTier(g)];
/* some players show what they are made of sooner than others: professionals, and a bit of luck per stat */
const readF = (p, k) => (0.65 + 0.8 * hashN(p.id + 'read' + k)) * (1.15 - 0.3 * ((p.ps && p.ps.pro) || 0.5));
const hintAt = (p, k) => 4 * readF(p, k);
const knowAt = (p, k) => 10 * readF(p, k);
/* young players grow fast, growth fades after the late twenties */
const ageF = a => (a <= 20 ? 1.4 : a <= 23 ? 1.2 : a <= 26 ? 1 : a <= 29 ? 0.7 : a <= 32 ? 0.4 : 0.2);

/* old saves and fresh players: age, grades, progress. Old saves get values from a hash of the id, without the match RNG */
const hashN = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
function addGrowth(p) {
  if (p.age == null) p.age = 18 + Math.floor(hashN(p.id + 'age') * 15);
  if (!p.pot) {
    p.pot = {};
    for (const k of STATS) {
      let x = hashN(p.id + k) * 100;
      p.pot[k] = 'B';
      for (let i = 0; i < GRADES.length; i++)
        if ((x -= GRADE_W[i]) < 0) {
          p.pot[k] = GRADES[i];
          break;
        }
    }
  }
  p.xp = p.xp || {};
  p.seen = p.seen || {};
  p.pk = p.pk || {};
  p.inj = p.inj || 0;
}

/* surnames already in the league, so two players rarely share one */
const NAMES_USED = new Set();
/* after loading, and each summer: the names of everyone in the game now */
function namesInUse() {
  NAMES_USED.clear();
  for (const T of [...G.teams, ...(G.ext || [])]) for (const p of T.squad) NAMES_USED.add(p.name);
}
/* a free surname and a first name from the same country. One draw however many names
   are taken */
function pickName(nat, used) {
  const k = String(R()),
    free = nat.l.filter(n => !used.has(n) && !NAMES_USED.has(n)),
    from = free.length ? free : nat.l,
    at = (a, t) => a[Math.floor(hashN(k + t) * a.length)],
    name = at(from, 'l');
  used.add(name);
  NAMES_USED.add(name);
  return { first: at(nat.f, 'f'), name };
}
function pickNation() {
  let t = R() * NATIONS.reduce((a, n) => a + n.w, 0);
  for (const n of NATIONS) if ((t -= n.w) < 0) return n;
  return NATIONS[0];
}
/* np: a natural position to use instead of a rolled one */
function mkPlayer(pos, lvl, used, np) {
  const nat = pickNation(),
    { first, name } = pickName(nat, used);
  /* wide spread: real strengths and real weaknesses */
  const v = () => clamp(Math.round(lvl + (R() + R() + R() - 1.5) * 24), 12, 92);
  const p = {
    id: uid(),
    first,
    nat: nat.c,
    name,
    pos,
    pac: v(),
    sho: v(),
    pas: v(),
    tac: v(),
    sta: v(),
    drb: v(),
    str: v(),
    ref: ri(5, 18),
    rch: ri(5, 18),
    hnd: ri(5, 18),
    dis: ri(5, 18),
    fit: 100,
    goals: 0,
    apps: 0,
    skin: pick(SKIN),
    hair: R()
  };
  p.hair = hairFor(p.skin, p.hair);
  const b = (k, d) => (p[k] = clamp(p[k] + d, 8, 95));
  if (pos === 'GK') {
    /* one keeping level, with each part of it a bit stronger or weaker */
    const kb = v() + 5;
    for (const k of ['ref', 'rch', 'hnd']) p[k] = clamp(kb + ri(-9, 9), 10, 95);
    p.dis = clamp(p.pas + ri(-6, 10), 10, 95);
    b('sho', -22);
    b('pac', -8);
    b('drb', -25);
  }
  /* natural position and its stat profile: the quickest players end up on the wings */
  p.np =
    pos === 'GK'
      ? 'GK'
      : pos === 'DF'
        ? R() < 0.55
          ? 'CB'
          : 'FB'
        : pos === 'MF'
          ? (x => (x < 0.23 ? 'DM' : x < 0.58 ? 'CM' : x < 0.74 ? 'AM' : 'W'))(R())
          : R() < 0.7
            ? 'ST'
            : 'W';
  if (np) p.np = np;
  const PROF = {
    CB: { tac: 12, str: 10, pac: -6, sho: -12, drb: -10 },
    FB: { tac: 6, pac: 8, sta: 6, sho: -10, drb: -2 },
    DM: { tac: 8, pas: 6, sta: 4, str: 3, sho: -4 },
    CM: { pas: 10, sta: 6, drb: 3 },
    AM: { pas: 7, drb: 7, sho: 5, tac: -12, str: -5 },
    W: { pac: 12, drb: 10, tac: -10, str: -8, sho: pos === 'FW' ? 6 : 0 },
    ST: { sho: 13, str: 4, pac: 2, tac: -14 }
  };
  for (const [k, d] of Object.entries(PROF[p.np] || {})) b(k, Math.round(d * 1.4));
  /* age: young players start a little lower and have room to grow */
  p.age = Math.round(17 + R() * 8 + R() * 9);
  if (p.age <= 20) for (const k of ['sho', 'pas', 'tac', 'drb']) b(k, -5);
  else if (p.age <= 23) for (const k of ['sho', 'pas', 'tac', 'drb']) b(k, -2);
  if (p.age >= 31) b('pac', -(p.age - 30) * 2);
  p.tec = tecFrom(p, p.first + p.name + p.age);
  p.pot = {};
  for (const k of STATS) if (k !== 'tec') p.pot[k] = rollGrade();
  p.pot.tec = gradeOf(hashN(p.first + p.name + 'tecg'));
  persona(p);
  if (p.tall) b('str', 7);
  /* strong foot, from who he is (no draw, so leagues stay the same) */
  p.ft = footOf(p.first + p.name + p.pac + p.sho + p.age);
  return p;
}
