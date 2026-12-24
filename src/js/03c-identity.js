/* ---------- club identity: a squad built for one way of playing, and the manager in charge ----------
   The two are rolled apart. Every squad suits at least one formation; how well the manager's plan fits it
   varies from good to not at all. */
/* f: formations this squad is built for, with weights. sh: where its players are stronger and weaker than usual,
   per natural position ('*' for everyone). Only the shape changes: a player's rating stays what it was */
const KINDS = {
  deep: {
    f: { '5-3-2': 6, '4-4-2': 2, '4-1-4-1': 2 },
    st: 'counter',
    sh: { CB: { str: 10, tac: 4 }, ST: { pac: 14, str: -4 }, CM: { sta: 8, pas: -6, tec: -10 } }
  },
  wings: {
    f: { '4-4-2': 5, '4-3-3': 3, '3-4-3': 2 },
    st: 'wing',
    sh: {
      W: { pac: 8, drb: 8, tac: -8 },
      FB: { pac: 6, sta: 6 },
      ST: { str: 14, pac: -6 },
      CM: { pas: -6, sta: 6 }
    }
  },
  pass: {
    f: { '4-3-3': 5, '4-2-3-1': 3, '4-4-2 ◆': 2 },
    st: 'short',
    sh: { '*': { tec: 9, pas: 7, str: -11 } }
  },
  long: {
    f: { '4-4-2': 7, '5-3-2': 2, '4-3-3': 1 },
    st: 'direct',
    sh: { '*': { str: 9, sta: 6, tec: -11, drb: -4 } }
  },
  middle: {
    f: { '4-1-4-1': 4, '3-5-2': 3, '4-3-3 DM': 3 },
    st: 'short',
    sh: { DM: { tac: 10, pas: 4 }, CM: { sta: 6, tac: 4 }, ST: { sho: -10, str: 8 } }
  },
  shoot: {
    f: { '4-2-3-1': 5, '4-4-2 ◆': 3, '4-3-3': 2 },
    st: 'shoot',
    sh: {
      CM: { sho: 16, tac: -10 },
      AM: { sho: 14, pas: -4 },
      W: { sho: 12, pas: -6 },
      DM: { sho: 8 },
      CB: { tac: -6, pac: 6 }
    }
  },
  attack: {
    f: { '3-4-3': 7, '4-3-3': 3 },
    st: 'wing',
    sh: { ST: { drb: 8, pac: 6 }, W: { sho: 8, tac: -8 }, CB: { pac: 8, str: -6 }, FB: { pac: 6, tac: -8 } }
  }
};
/* how well the manager's plan suits the squad: good, half, or a stubborn man with the wrong plan */
const FIT_ODDS = {
  under: [0.3, 0.4, 0.3],
  mid: [0.4, 0.35, 0.25],
  giant: [0.5, 0.25, 0.25]
};
const pickW = o => {
  let r = R() * Object.values(o).reduce((a, x) => a + x, 0);
  for (const k in o) if ((r -= o[k]) < 0) return k;
  return Object.keys(o)[0];
};
/* how a club likes to play depends on how strong it is: big clubs mostly have the ball, small ones mostly sit deep
   or go long, and the ones in between can be anything. A big club on the counter is the rare exception */
const TIER = {
  top: {
    kind: { deep: 1, wings: 5, pass: 5, long: 1, middle: 4, shoot: 2, attack: 4 },
    style: { short: 4, wing: 4, shoot: 2, direct: 1, counter: 1 }
  },
  mid: {
    kind: { deep: 1, wings: 1, pass: 1, long: 1, middle: 1, shoot: 1, attack: 1 },
    style: { short: 1, wing: 1, shoot: 1, direct: 1, counter: 1 }
  },
  low: {
    kind: { deep: 9, wings: 1, pass: 1, long: 5, middle: 1, shoot: 1, attack: 1 },
    style: { short: 1, wing: 1, shoot: 2, direct: 4, counter: 4 }
  }
};
const TOP_LVL = 53,
  tierOf = lvl => TIER[lvl >= TOP_LVL ? 'top' : lvl <= 46 ? 'low' : 'mid'];
/* two of the three strongest clubs both sitting deep */
function twoDeep(teams) {
  return (
    [...teams]
      .sort((a, b) => rating(b) - rating(a))
      .slice(0, 3)
      .filter(T => T.tactic.style === 'counter').length > 1
  );
}
function shapeTo(p, kind) {
  const K = KINDS[kind];
  if (!K || p.pos === 'GK') return p;
  const was = ovrNP(p, p.np),
    add = { ...(K.sh['*'] || {}), ...(K.sh[p.np] || {}) },
    put = (k, d) => (p[k] = clamp(p[k] + d, 8, 95));
  for (const k in add) put(k, Math.round(add[k] * rnd(0.4, 1.4)));
  /* back to the rating he had */
  for (let i = 0; i < 3; i++) {
    const d = was - ovrNP(p, p.np);
    if (d) for (const k of Object.keys(NP_W[p.np])) put(k, d);
  }
  return p;
}
/* the natural positions a formation asks for in a line */
const npsOf = (form, ln) => FORM[form].filter(s => s[2] === ln).map(slotNP);
/* the one this club is shortest of in a line, for signings */
function wantNP(T, ln) {
  if (ln === 'GK') return 'GK';
  const need = {};
  for (const n of npsOf(T.tactic.form, ln)) need[n] = (need[n] || 0) + 1;
  const short = Object.keys(need).sort(
    (a, b) =>
      T.squad.filter(p => p.np === a).length / need[a] - T.squad.filter(p => p.np === b).length / need[b]
  );
  return short[0];
}
/* starters away from their natural position if this club plays this formation */
function misfits(T, form) {
  const X = { squad: [...T.squad], tactic: { form } };
  autoPick(X, 'fr');
  return X.squad.slice(0, 11).filter((p, i) => fitAt(p, FORM[form][i]) < 1).length;
}
/* the position with the least cover for this club's formation, in words */
function thinTxt(T) {
  const need = {},
    n = np => T.squad.filter(p => p.np === np).length;
  for (const s of FORM[T.tactic.form]) if (s[2] !== 'GK') need[slotNP(s)] = (need[slotNP(s)] || 0) + 1;
  const [np, k] = Object.entries(need).sort((a, b) => n(a[0]) - a[1] - (n(b[0]) - b[1]))[0],
    name = NP_NAME[np].toLowerCase(),
    many = n(np) === 1 ? name : name + 's',
    c = n(np);
  return c < k
    ? `${T.tactic.form} needs ${k} ${name}${k > 1 ? 's' : ''} and we have ${c || 'none'}.`
    : `We only have ${c} ${many}${c > k ? '' : ', so there is no cover if one gets hurt'}.`;
}
const mgrName = () => {
  const n = R() < 0.7 ? NATIONS[0] : pickNation();
  return `${pick(n.f)} ${pick(n.l)}`;
};
const lastName = n => n.split(' ').slice(1).join(' ');
/* a manager for this squad: his formation and style, and how well they suit it */
function rollManager(T, odds) {
  const K = KINDS[T.kind],
    r = R(),
    fit = r < odds[0] ? 'good' : r < odds[0] + odds[1] ? 'half' : 'bad',
    all = shuffle(Object.keys(FORM)).map(f => [f, misfits(T, f)]),
    by = f => all.sort((a, b) => f(a[1]) - f(b[1]));
  const some = a => a[ri(0, a.length - 1)][0];
  let form;
  if (fit === 'good') form = by(n => n)[0][0];
  else if (fit === 'half') form = by(n => Math.abs(n - 2.5))[0][0];
  else {
    const worst = all.filter(x => x[1] >= 4);
    form = worst.length ? some(worst) : by(n => -n)[0][0];
  }
  const own = K ? K.st : T.tactic.style,
    other = pickW({ ...tierOf(T.lvl).style, [own]: 0 }),
    style = R() < { good: 0.85, half: 0.55, bad: 0.25 }[fit] ? own : other;
  return { n: mgrName(), y: ri(1, 5), fit, form, style };
}
/* everything that makes a club: its squad, its manager and his plan */
function buildClub(lvl, story, own) {
  const kind = pickW(tierOf(lvl).kind),
    form = pickW(KINDS[kind].f),
    T = { lvl, kind, squad: mkSquad(lvl, form, kind), tactic: { form, style: KINDS[kind].st, ment: 1 } };
  rollTypes(T.squad, lvl, story);
  const g = rollManager(T, FIT_ODDS[own ? story : 'mid']);
  T.mgr = g;
  T.tactic.form = g.form;
  T.tactic.style = g.style;
  T.fam = {};
  for (const k in STYLES) T.fam[k] = own ? ri(20, 30) : 20;
  T.fam[g.style] = own
    ? { good: 65, half: 52, bad: 42 }[g.fit] + ({ giant: 8, under: -8 }[story] || 0)
    : Math.round(35 + lvl * 0.6) - { good: 0, half: 5, bad: 12 }[g.fit];
  autoPick(T);
  return T;
}

/* ----- the team you inherit ----- */
const HOW_PLAYED = {
  short: 'with a lot of short passing',
  direct: 'with long balls forward',
  wing: 'and wanted the ball out on the wings',
  shoot: 'and told everyone to shoot from distance',
  counter: 'sitting deep and hitting teams on the break'
};
function inherit(T, story) {
  const g = T.mgr,
    xi = T.squad.slice(0, 11),
    sl = FORM[g.form],
    off = xi.filter((p, i) => fitAt(p, sl[i]) < 1),
    who = lastName(g.n);
  delete T.mgr;
  g.y = g.fit === 'bad' ? 1 : { under: ri(1, 2), mid: ri(3, 5), giant: ri(6, 10) }[story];
  g.why =
    g.fit === 'good'
      ? pick(['He retired in May.', 'He left in the summer, on good terms.'])
      : g.fit === 'half'
        ? "Results were average, and his contract wasn't renewed."
        : `He never changed it, and was sacked in ${pick(['February', 'March', 'April'])} after ${pick(['seven defeats in nine', 'eight defeats in ten', 'nine defeats in eleven'])} matches.`;
  /* months in the wrong position: low on form until they're back where they belong */
  if (g.fit !== 'good')
    for (const p of off) {
      p.form = g.fit === 'bad' ? -0.4 : -0.2;
      p.low = 1;
    }
  /* his favourite */
  const outf = xi.filter(p => p.pos !== 'GK' && p.ptype !== 'prod'),
    fav = (g.fit === 'bad' && off.length ? off : outf).slice().sort((a, b) => b.age - a.age)[0];
  if (fav) {
    const at = slotNP(sl[xi.indexOf(fav)]);
    fav.age = Math.max(fav.age, 29);
    fav.note = off.includes(fav)
      ? `${who} always played him as ${aNP(at)}.`
      : `${who} picked him every week.`;
    g.fav = fav.id;
  }
  /* the one he never used: as good as the men who start, if there's a place for him */
  const need = new Set(sl.map(slotNP)),
    un = T.squad
      .slice(11)
      .filter(p => p.pos !== 'GK')
      .sort((a, b) => need.has(a.np) - need.has(b.np) || ovrNP(b, b.np) - ovrNP(a, a.np))[0];
  if (un) {
    const avg = outf.reduce((a, p) => a + ovrNP(p, p.np), 0) / outf.length,
      before = { ...un },
      order = [...T.squad];
    /* as good as he can be without this manager picking him */
    for (let up = clamp(Math.round(avg + 4 - ovrNP(un, un.np)), 0, 16); up >= 0; up--) {
      for (const k of Object.keys(NP_W[un.np])) un[k] = clamp(before[k] + up, 8, 95);
      autoPick(T);
      if (T.squad.indexOf(un) > 10) break;
    }
    T.squad = order;
    un.note = need.has(un.np)
      ? `${who} hardly ever picked him.`
      : `${who} had no place for ${aNP(un.np)} in his ${g.form}.`;
    g.un = un.id;
  }
  return g;
}
const yearsTxt = y => (y <= 1 ? 'for one season' : `for ${y} years`);
function prevText(g) {
  return `${g.n} was the manager here ${yearsTxt(g.y)}. He played ${g.form}, ${HOW_PLAYED[g.style]}. ${g.to != null ? (g.fit === 'good' ? `He left to manage ${G.teams[g.to].name}.` : `${g.why} He now manages ${G.teams[g.to].name}.`) : g.why}`;
}
/* now and then he has found a job at another club in the league */
function prevMoves() {
  const g = G.prev;
  if (!g || R() > 0.35) return;
  const us = rating(US()),
    c = G.teams
      .map((T, i) => [T, i])
      .filter(
        ([T, i]) => i && !(g.style === 'counter' && T.lvl >= TOP_LVL) && (g.fit !== 'good' || rating(T) > us)
      );
  if (c.length) g.to = pick(c)[1];
}
/* settled once the new club starts: he takes his plan with him */
function prevSettles() {
  const g = G.prev;
  if (!g || g.to == null) return;
  const T = G.teams[g.to],
    n = misfits(T, g.form);
  T.mgr = {
    n: g.n,
    y: 0,
    form: g.form,
    style: g.style,
    fit: n <= 1 ? 'good' : n <= 3 ? 'half' : 'bad',
    prev: true
  };
  T.tactic.form = g.form;
  T.tactic.style = g.style;
  T.fam[g.style] = Math.max(T.fam[g.style] || 0, 48);
  autoPick(T);
}
/* he's back in his own position: the form he lost comes back (called after a match) */
function backInPlace(p) {
  if (!p.low) return;
  const i = US().squad.indexOf(p);
  if (i < 0 || i > 10 || fitAt(p, FORM[US().tactic.form][i]) < 1) return;
  p.form = clamp((p.form || 0) + 0.15, -1, 1);
  if (p.form >= 0) delete p.low;
}

/* ----- the other clubs' managers over the summer ----- */
function managersSummer() {
  const out = [],
    rank = [...G.teams].sort((a, b) => rating(b) - rating(a));
  G.teams.forEach((T, i) => {
    if (!i) return;
    if (!T.mgr) {
      const n = misfits(T, T.tactic.form);
      T.mgr = { n: mgrName(), y: ri(1, 4), ...T.tactic, fit: n <= 1 ? 'good' : n <= 3 ? 'half' : 'bad' };
    }
    const g = T.mgr,
      poor = T.lp >= 7 || T.lp - rank.indexOf(T) - 1 >= 2,
      sack = R() < (poor ? (g.fit === 'good' ? 0.2 : 0.6) : 0),
      stops = !sack && R() < 0.05;
    aiLearns(T);
    g.y++;
    if (!sack && !stops) return;
    for (let n = 0; n < 6; n++) {
      T.mgr = { ...rollManager(T, [0.45, 0.35, 0.2]), y: 0 };
      T.tactic.form = T.mgr.form;
      T.tactic.style = T.mgr.style;
      if (!twoDeep(G.teams)) break;
    }
    T.fam[T.mgr.style] = Math.max(T.fam[T.mgr.style] || 0, 45);
    autoPick(T);
    out.push({ club: T.name, old: g.n, n: T.mgr.n, sack });
  });
  return out;
}
const mgrLine = T =>
  T.mgr
    ? `<p class="note" style="margin:0 0 8px">Manager: <b>${esc(T.mgr.n)}</b>, ${T.mgr.y ? `${T.mgr.y} ${T.mgr.y > 1 ? 'seasons' : 'season'} in charge` : 'new this season'}.${T.mgr.prev ? ' He was the manager here before you.' : ''} ${MGR_KIND[mgrKind(T)]}</p>`
    : '';
const mgrMeets = T =>
  T.mgr && T.mgr.prev
    ? `<p class="note" style="margin:0 0 6px"><b>${esc(T.mgr.n)}</b>, who managed us before you, is in charge there.</p>`
    : '';
