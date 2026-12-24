/* ---------- player types: a few players at each club with a story and a catch ----------
   On top of the normal spread, never instead of it. Each club rolls for each type; most have one or none,
   none has more than two. None of them is free strength: the veteran fades and is dear, the prodigy isn't
   ready, the specialist is ordinary apart from one thing, the legend is solid rather than special, and the
   fallen talent has a reason he is playing down here. */
const PT_CHANCE = { vet: 0.15, prod: 0.2, spec: 0.2, legend: 0.15, fallen: 0.1 };
/* what kind of club makes which type more likely */
const PT_STORY = {
  giant: { vet: 2, prod: 0.6 },
  under: { prod: 2, vet: 0.6 },
  mid: { legend: 1.5 }
};
const PT_MAX = 2;
/* chance one of the free agents is a veteran from higher up */
const PT_FA_VET = 0.3;
/* young players in a veteran's position learn faster while he is around */
const PT_MENTOR = 1.15;
/* a club legend starting at home: the side's mood at kick-off, and the extra lift when he scores */
const PT_LEGEND_KO = 0.15,
  PT_LEGEND_GOAL = 0.15;
/* the stats a player is judged on, by natural position */
const PT_KEY = {
  GK: ['ref', 'rch', 'hnd'],
  CB: ['tac', 'str', 'pas'],
  FB: ['pac', 'tac', 'sta'],
  DM: ['tac', 'pas', 'sta'],
  CM: ['pas', 'tec', 'sta'],
  AM: ['pas', 'drb', 'tec'],
  W: ['pac', 'drb', 'tec'],
  ST: ['sho', 'pac', 'drb']
};
/* the specialist's one thing: the stat, the trait that goes with it, and who it suits */
const PT_SPEC = {
  rocket: { k: 'sho', tr: 'rocket', np: ['ST', 'CM', 'AM', 'W', 'DM'] },
  dead: { k: 'sho', tr: 'dead', np: ['CM', 'AM', 'DM', 'W', 'FB', 'CB', 'ST'] },
  aerial: { k: 'str', tr: 'aerial', np: ['CB', 'ST'] },
  crosser: { k: 'pas', tr: 'crosser', np: ['W', 'FB'] }
};
/* backstory, in the club's own plain words */
const PT_STORY_LINES = {
  vet: [
    'Eight seasons in the Second Division before coming home.',
    'Played over three hundred games higher up. Wanted a last few years somewhere quieter.',
    'Captained a bigger club for a long time. His knees told him it was time to drop down.',
    'Back in the county where he grew up, for the end of his career.'
  ],
  prod: [
    'The youth coach has been talking about him since he was fourteen.',
    'Still at school a year ago. Already trains with the first team.',
    'Grew up two streets from the ground. Raw, but the coaches think there is something there.'
  ],
  rocket: ["Doesn't score many, but the ones he scores come from a long way out."],
  dead: ['Stays behind after training to practise free kicks. Has done for years.'],
  aerial: ['Wins nearly everything in the air. The rest of his game is ordinary.'],
  crosser: ["Can put a ball on a team-mate's head from anywhere on the wing."],
  legend: [
    'Has been at the club since he was eleven.',
    'Over two hundred games for the club, more than anyone else in the squad.',
    "Turned down bigger clubs twice. The crowd haven't forgotten."
  ],
  fragile: ['Was on the books of a big club at eighteen. Two bad knee injuries later, he is here.'],
  lazy: ['Everyone says he could play higher. Nobody has got him to train like it yet.'],
  hot: ['Good enough for the clubs above us. Sent off too often for them to keep him.']
};
const ptLine = p => {
  const ls = PT_STORY_LINES[p.ptype === 'spec' || p.ptype === 'fallen' ? p.pkind : p.ptype] || [];
  return ls.length ? ls[Math.floor(hashN(p.id + 'story') * ls.length)] : '';
};
const ptBump = (p, k, v) => (p[k] = clamp(Math.round(v), 8, 95));
const ptRecalc = p => {
  p.wr = +(0.55 + p.ps.wr * 0.6).toFixed(2);
  p.agg = +(0.3 + p.ps.tmp * 0.7).toFixed(2);
};
/* turn a player into one of the types; lvl is his club's level */
function applyType(p, t, lvl) {
  p.ptype = t;
  const key = PT_KEY[p.np] || PT_KEY.CM;
  if (t === 'vet') {
    p.age = ri(32, 35);
    const cls = lvl + ri(16, 22);
    const ks =
      p.pos === 'GK'
        ? ['hnd', 'ref', 'dis']
        : ['pas', 'tec', ...(p.np === 'CB' || p.np === 'DM' ? ['tac'] : p.np === 'ST' ? ['sho'] : [])];
    for (const k of ks) ptBump(p, k, Math.max(p[k], cls + ri(-3, 3)));
    ptBump(p, 'pac', p.pac - ri(4, 10));
    ptBump(p, 'sta', p.sta - ri(3, 8));
    p.ps.cmp = Math.max(p.ps.cmp, 0.8);
    p.con = 1;
  } else if (t === 'prod') {
    p.age = ri(17, 19);
    for (const k of ['sho', 'pas', 'tac', 'drb', 'tec']) ptBump(p, k, p[k] - 4);
    for (const k of shuffle(key.filter(k => k !== 'sta')).slice(0, R() < 0.5 ? 1 : 2))
      p.pot[k] = R() < 0.1 ? 'SSS' : R() < 0.55 ? 'SS' : 'S';
  } else if (t === 'spec') {
    const kinds = Object.keys(PT_SPEC).filter(s => PT_SPEC[s].np.includes(p.np));
    const s = pick(kinds.length ? kinds : ['dead']),
      sp = PT_SPEC[s];
    p.pkind = s;
    ptBump(p, sp.k, Math.max(p[sp.k], ri(85, 92)));
    if (s === 'aerial') p.tall = 1;
    if (!has(p, sp.tr)) {
      const good = p.tr.filter(x => !TRAITS[x.id].flaw);
      if (good.length >= 2) p.tr.splice(p.tr.indexOf(good[0]), 1);
      p.tr.push({ id: sp.tr, ev: 0 });
    }
  } else if (t === 'legend') {
    p.age = ri(27, 31);
    p.ps.ldr = Math.max(p.ps.ldr, +rnd(0.75, 0.95).toFixed(2));
    p.ps.pro = Math.max(p.ps.pro, 0.6);
    for (const k of key) ptBump(p, k, Math.max(p[k], lvl + ri(5, 10)));
    p.con = Math.max(p.con || 0, 3);
  } else if (t === 'fallen') {
    p.age = ri(23, 28);
    for (const k of key) ptBump(p, k, p[k] + ri(8, 12));
    p.pkind = pick(['fragile', 'lazy', 'hot']);
    if (p.pkind === 'lazy') {
      p.ps.wr = Math.min(p.ps.wr, 0.12);
      p.ps.pro = Math.min(p.ps.pro, 0.15);
    }
    if (p.pkind === 'hot') p.ps.tmp = Math.max(p.ps.tmp, 0.9);
    ptRecalc(p);
  }
  p.story = ptLine(p);
  return p;
}
/* a new club's squad: roll each type, at most two, each on a different player */
function rollTypes(squad, lvl, story) {
  const mul = PT_STORY[story] || {},
    taken = new Set();
  let n = 0;
  for (const t of shuffle(Object.keys(PT_CHANCE))) {
    if (n >= PT_MAX) break;
    if (R() >= PT_CHANCE[t] * (mul[t] || 1)) continue;
    const pool = squad.filter(
      p =>
        !taken.has(p) &&
        (p.pos !== 'GK' || (t === 'vet' && R() < 0.15)) &&
        (t !== 'spec' || Object.values(PT_SPEC).some(s => s.np.includes(p.np)))
    );
    if (!pool.length) continue;
    const p = pool[ri(0, pool.length - 1)];
    applyType(p, t, lvl);
    taken.add(p);
    n++;
  }
}
const storyOfLvl = l => (l <= 46 ? 'under' : l >= 54 ? 'giant' : 'mid');
/* is his story known to you? Your own veterans and legends you know from day one; the rest show over time.
   Other clubs' veterans and legends are common knowledge; the others take scouting */
function typeKnown(p) {
  if (!p.ptype) return false;
  const own = US().squad.includes(p);
  if (p.ptype === 'vet' || p.ptype === 'legend') return true;
  if (!own) return knOf(p.id) >= 0.7;
  if (p.ptype === 'spec') return true;
  if (p.ptype === 'prod') return STATS.some(k => GR[p.pot[k]] >= 1.8 && p.pk && p.pk[k]);
  return (p.apps || 0) >= 5;
}
/* a youngster with real potential found some other way (market gem, youth day) is a prodigy too */
function markProdigy(p) {
  p.ptype = 'prod';
  p.story = ptLine(p);
}
/* before a match: the opponent's player with a known story, if he starts */
function oppStory(T) {
  const p = T.squad.slice(0, 11).find(q => q.story && typeKnown(q));
  return p
    ? `<p class="note" style="margin:0 0 6px"><b>${esc(p.first)} ${esc(p.name)}</b>, ${(NP_NAME[p.np] || p.pos).toLowerCase()}. ${esc(p.story)}</p>`
    : '';
}
