/* ---------- personality, traits, quirks ---------- */
/* seven sliders, 0..1. Two dice averaged, so extremes are rarer than the middle */
const AX = [
  {
    k: 'wr',
    n: 'Work rate',
    lo: 'Lazy',
    hi: 'Tireless',
    tip: 'How much he runs: tracking back, pressing, making runs.'
  },
  {
    k: 'cmp',
    n: 'Composure',
    lo: 'Panicky',
    hi: 'Ice-cold',
    tip: 'Keeps his head when pressed and in front of goal.'
  },
  { k: 'tmp', n: 'Temperament', lo: 'Calm', hi: 'Hot-headed', tip: 'How hard he flies into challenges.' },
  {
    k: 'ego',
    n: 'Ego',
    lo: 'Team player',
    hi: 'Selfish',
    tip: 'Shoots and dribbles himself, or looks for a better-placed team-mate.'
  },
  {
    k: 'cnf',
    n: 'Confidence',
    lo: 'Fragile',
    hi: 'Unshakeable',
    tip: 'How much his form swings after a good or bad game.'
  },
  {
    k: 'pro',
    n: 'Professionalism',
    lo: 'Slacker',
    hi: 'Model pro',
    tip: 'How quickly he improves in training and recovers after games.'
  },
  {
    k: 'ldr',
    n: 'Leadership',
    lo: null,
    hi: 'Leader',
    tip: 'Lifts the players around him when it gets tense.'
  }
];
const TRAITS = {
  dead: {
    n: 'Dead-ball specialist',
    d: 'Free kicks and corners are his thing: sharper on goal, sweeter deliveries.',
    ok: p => p.pos !== 'GK' && (p.sho >= 45 || p.pas >= 50),
    w: 0.8,
    need: 2,
    how: 'set pieces'
  },
  rocket: {
    n: 'Long-range rocket',
    d: 'Shoots from distance more often, and far more accurately.',
    ok: p => p.pos !== 'GK' && p.sho >= 35,
    w: 1.5,
    need: 3,
    how: 'scoring from distance'
  },
  poacher: {
    n: 'Poacher',
    d: 'Always seems to be where the rebound falls. Deadly from close range.',
    ok: p => p.pos === 'FW' && p.sho >= 45,
    w: 2,
    need: 2,
    how: 'a close-range finish'
  },
  finesse: {
    n: 'Finesse',
    d: 'Bends it into the far corner.',
    ok: p => p.pos !== 'GK' && p.pas >= 55 && p.sho >= 40,
    w: 2,
    need: 2,
    how: 'a curled finish'
  },
  aerial: {
    n: 'Aerial threat',
    d: 'Wins headers and attacks crosses and corners.',
    ok: p => p.pos !== 'GK' && p.tall,
    w: 2,
    need: 3,
    how: 'winning it in the air'
  },
  speed: {
    n: 'Speedster',
    d: 'Even quicker than his pace says. Loves running in behind.',
    ok: p => p.pos !== 'GK' && p.pac >= 55,
    w: 2,
    need: 3,
    how: 'bursting clear in behind'
  },
  play: {
    n: 'Playmaker',
    d: 'Spots the through ball, and reads the risk of a pass well.',
    ok: p => p.pos !== 'GK' && p.pas >= 52,
    w: 2,
    need: 3,
    how: 'a killer pass'
  },
  show: {
    n: 'Showboat',
    d: 'Takes players on, and keeps the ball closer while doing it. Sometimes too often.',
    ok: p => p.pos !== 'GK' && p.drb >= 52,
    w: 2,
    need: 3,
    how: 'beating his man'
  },
  wall: {
    n: 'Wall',
    d: 'Rarely loses a duel.',
    ok: p => p.pos !== 'GK' && p.tac >= 50 && p.str >= 50,
    w: 2,
    need: 3,
    how: 'winning tackles'
  },
  engine: {
    n: 'Engine',
    d: 'Hardly gets tired, so he can press all game.',
    ok: p => p.pos !== 'GK' && p.sta >= 52,
    w: 2,
    need: 2,
    how: 'still flying at the end of games'
  },
  crosser: {
    n: 'Crosser',
    d: 'Stays wide, goes down the line and whips in dangerous crosses.',
    ok: p => p.pos !== 'GK' && p.pas >= 50,
    w: 1.5,
    need: 3,
    how: 'a cross that led to a goal'
  },
  inside: {
    n: 'Cuts inside',
    d: 'From the wing he likes to come inside onto a shooting angle.',
    ok: p => (p.pos === 'MF' || p.pos === 'FW') && p.sho >= 45,
    w: 1.5,
    need: 3,
    how: 'cutting in from the flank to shoot'
  },
  cat: {
    n: 'Cat',
    d: 'Lightning reactions. More fingertip saves.',
    ok: p => p.pos === 'GK' && p.ref >= 45,
    w: 4,
    need: 2,
    how: 'a reflex save'
  },
  super: {
    n: 'Supersub',
    d: 'Comes on after the hour and runs at tired defenders.',
    ok: () => false, // never drawn with the others: see subTrait
    w: 0,
    need: 3,
    how: 'changing matches from the bench'
  },
  nervy: {
    n: 'Nervy',
    flaw: 1,
    d: 'Snatches at chances when the goal is close.',
    ok: p => p.pos !== 'GK',
    w: 2,
    need: 2,
    how: 'fluffing a sitter'
  },
  watch: {
    n: 'Ball-watcher',
    flaw: 1,
    d: 'Loses track of his runner.',
    ok: p => p.pos === 'DF' || p.pos === 'MF',
    w: 2,
    need: 2,
    how: 'losing his man for a goal'
  },
  moan: {
    n: 'Moaner',
    flaw: 1,
    d: 'Complains after goals against, and the players around him wobble.',
    ok: p => p.pos !== 'GK' || R() < 0.3,
    w: 1,
    need: 2,
    how: 'moaning at team-mates'
  }
};
const CELE = [
  ['slide', 'knee slide'],
  ['flip', 'backflip'],
  ['shush', 'finger to the lips'],
  ['wave', 'shy little wave'],
  ['wheel', 'cartwheel'],
  ['plane', 'aeroplane run'],
  ['sky', 'point to the sky'],
  ['flex', 'flex for the crowd'],
  ['hero', 'superhero pose'],
  ['ear', 'hand cupped to the ear'],
  ['robot', 'robot dance'],
  ['bow', 'bow to the crowd'],
  ['dive', 'belly-slide dive'],
  ['pump', 'quiet fist pump']
];
const SUPER = [
  'always ties his laces twice before a corner',
  'touches the grass before every half',
  'has worn the same shin pads since he was twelve',
  'eats exactly one banana at half-time',
  'must be last out of the tunnel',
  'kisses the badge, even in training',
  'talks to the ball before free kicks',
  'refuses to step on the halfway line'
];
/* dribbling and strength came later: players from older saves get them from what they already are */
function addStats(p) {
  if (!p.np) p.np = npFromStats(p);
  if (!p.ft) p.ft = footOf(p.id);
  if (p.drb == null)
    p.drb = clamp(
      Math.round(
        0.55 * p.pac + 0.3 * p.pas + 0.15 * p.sho + (p.pos === 'GK' ? -20 : p.pos === 'DF' ? -5 : 3)
      ),
      8,
      95
    );
  if (p.tec == null) {
    p.tec = tecFrom(p, p.id);
    if (p.pot && !p.pot.tec) p.pot.tec = gradeOf(hashN(p.id + 'tecg'));
  }
  /* older saves had one keeper stat: split it, each part a little different, the same every time */
  if (p.ref == null) {
    const g = p.gk ?? 12,
      off = k => Math.round((hashN(p.id + k) - 0.5) * (p.pos === 'GK' ? 14 : 6));
    for (const k of ['ref', 'rch', 'hnd']) p[k] = clamp(g + off(k), 5, 95);
    p.dis = p.pos === 'GK' ? clamp(p.pas + off('dis'), 5, 95) : clamp(g + off('dis'), 5, 95);
    if (p.pot && p.pot.gk) for (const k of GK_STATS) p.pot[k] = p.pot.gk;
    if (p.seen && p.seen.gk) for (const k of GK_STATS) p.seen[k] = p.seen.gk;
    if (p.pk && p.pk.gk) for (const k of GK_STATS) p.pk[k] = true;
  }
  if (p.str == null)
    p.str = clamp(Math.round(0.5 * p.tac + 0.3 * p.sta + 0.2 * (100 - p.pac) + (p.tall ? 7 : 0)), 8, 95);
}
/* about one in twenty is a supersub; also in saves from before the trait existed */
function subTrait(p) {
  if (p.sbv) return;
  p.sbv = 1;
  if (
    p.pos !== 'GK' &&
    hashN(p.name + p.str + p.sta + p.pac + 'super') < 0.05 &&
    p.tr.filter(t => !TRAITS[t.id].flaw).length < 2
  )
    p.tr.push({ id: 'super', ev: 0 });
}
function persona(p) {
  addStats(p);
  addGrowth(p);
  if (p.ps) {
    /* players from before the winger traits existed: a few pick one up */
    if (p.wv == null) {
      p.wv = 1;
      const ok = ['crosser', 'inside'].filter(id => TRAITS[id].ok(p) && !p.tr.some(t => t.id === id));
      if (ok.length && p.tr.filter(t => !TRAITS[t.id].flaw).length < 2 && R() < 0.15)
        p.tr.push({ id: pick(ok), ev: 0 });
    }
    subTrait(p);
    return p;
  }
  p.wv = 1;
  if (p.tall == null) p.tall = R() < 0.35 ? 1 : 0;
  const two = () => +((R() + R()) / 2).toFixed(2);
  p.ps = {
    wr: p.wr != null ? clamp((p.wr - 0.55) / 0.6, 0, 1) : two(),
    cmp: two(),
    tmp: p.agg != null ? clamp((p.agg - 0.3) / 0.7, 0, 1) : two(),
    ego: two(),
    cnf: two(),
    pro: two(),
    ldr: +(R() * R()).toFixed(2)
  };
  p.wr = +(0.55 + p.ps.wr * 0.6).toFixed(2);
  p.agg = +(0.3 + p.ps.tmp * 0.7).toFixed(2);
  if (p.aw == null) p.aw = +rnd(0.45, 1).toFixed(2);
  /* traits: about half have none, some have one, a few two. Flaws come separately */
  p.tr = [];
  const pool = Object.entries(TRAITS).filter(([k, t]) => !t.flaw && t.ok(p));
  const n = R() < 0.5 ? 0 : R() < 0.8 ? 1 : 2;
  for (let i = 0; i < n && pool.length; i++) {
    const tot = pool.reduce((a, [, t]) => a + t.w, 0);
    let r = R() * tot,
      j = 0;
    for (; j < pool.length - 1; j++) {
      r -= pool[j][1].w;
      if (r <= 0) break;
    }
    p.tr.push({ id: pool[j][0], ev: 0 });
    pool.splice(j, 1);
  }
  if (R() < 0.25) {
    const fl = Object.entries(TRAITS).filter(([k, t]) => t.flaw && t.ok(p));
    if (fl.length) {
      let r = R() * fl.reduce((a, [, t]) => a + t.w, 0),
        j = 0;
      for (; j < fl.length - 1; j++) {
        r -= fl[j][1].w;
        if (r <= 0) break;
      }
      p.tr.push({ id: fl[j][0], ev: 0 });
    }
  }
  subTrait(p);
  p.cele = pickCele(p);
  p.sup = R() < 0.5 ? pick(SUPER) : null;
  p.form = 0;
  p.hl = p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
  return p;
}
const has = (p, id) => p.tr && p.tr.some(t => t.id === id);
function descr(p) {
  const ps = p.ps,
    out = [];
  for (const a of AX) {
    const v = ps[a.k],
      d = v - 0.5;
    if (a.k === 'ldr') {
      if (v > 0.62) out.push([v, a.hi, a.tip]);
      continue;
    }
    if (Math.abs(d) > 0.2) out.push([Math.abs(d), d > 0 ? a.hi : a.lo, a.tip]);
  }
  out.sort((a, b) => b[0] - a[0]);
  return out.length
    ? out.slice(0, 3)
    : [[0, 'Steady', 'Nothing extreme about him: a level-headed squad player.']];
}
/* evidence for a hidden trait. Enough moments and it is discovered */
function evid(m, id, n = 1) {
  const p = m.p,
    t = p.tr && p.tr.find(t => t.id === id);
  if (!t || t.found) return;
  t.ev += n;
  if (t.ev >= TRAITS[id].need) {
    t.found = { wk: G.week + 1, s: G.season, vs: M.teams[1 - m.ti].name };
    if (m.ti === 0) {
      (M.disc = M.disc || []).push({ p, id });
      say(`🔎 Discovered: ${p.name} is ${TRAITS[id].flaw ? 'a bit of a ' : 'a '}${TRAITS[id].n}!`, true);
    }
  }
}
