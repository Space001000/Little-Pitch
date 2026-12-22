/* ---------- the week: Monday, Wednesday, Saturday. Training, growth, fitness and injuries ---------- */
const DAYS = ['Monday', 'Wednesday', 'Saturday'];

const capS = t => t[0].toUpperCase() + t.slice(1);
/* ---------- training sessions ---------- */
const FOCI = [
  { id: 'shoot', n: 'Finishing school', st: { sho: 1 }, txt: 'Finishing, volleys, long efforts.' },
  { id: 'pass', n: 'Rondo circles', st: { pas: 1 }, txt: 'Rondos, switches, through balls.' },
  { id: 'drib', n: 'Cones & sprints', st: { drb: 1, pac: 0.5 }, txt: 'Cones, one-on-ones, sprints.' },
  { id: 'def', n: 'Back-line drill', st: { tac: 1, str: 0.4 }, txt: 'Tackling, jockeying, shape.' },
  { id: 'fit', n: 'Hill runs & gym', st: { sta: 1, str: 0.6 }, txt: 'Hard running and the gym. Tiring.' },
  {
    id: 'tech',
    n: 'Ball mastery',
    st: { tec: 1, drb: 0.4 },
    txt: 'Juggling, first touch, tricks and curlers.'
  },
  {
    id: 'set',
    n: 'Dead-ball practice',
    st: { sho: 0.4, pas: 0.3, tec: 0.3 },
    txt: 'Free kicks, corners, penalties.'
  },
  { id: 'tac', n: 'Shape walkthrough', st: {}, txt: 'Learn a playing style: familiarity goes up.' }
];
const INTENS = [
  ['light', 'Light', 0.5, 3],
  ['normal', 'Normal', 1, 7],
  ['hard', 'Hard', 1.5, 12]
];
/* familiarity a match adds to the style played, and the extra for playing it from kick-off to the end */
const FAM_MATCH = 2,
  FAM_KEPT = 1;
const PF_STATS = ['pac', 'sho', 'pas', 'tac', 'drb', 'tec', 'str', 'sta'];
const MAX_INJ = 3;

const GK_WORK = 0.14;
const trainPlan = T => (T.plan = T.plan || { focus: 'pass', int: 'normal', style: T.tactic.style, pf: [] });
const injured = T => T.squad.filter(p => p.inj > 0).length;

/* progress on one stat; a full bar is +1 */
function grow(p, k, amt, out) {
  if (p[k] >= 95 || amt <= 0) return;
  p.xp[k] = (p.xp[k] || 0) + amt * (p[k] >= 80 ? 0.6 : 1);
  while (p.xp[k] >= 1 && p[k] < 95) {
    p.xp[k] -= 1;
    p[k]++;
    if (out) out.push([p, k]);
  }
}
/* he has done this stat in training: the grade shows bit by bit */
function study(p, k, w, notes) {
  const before = p.seen[k] || 0;
  p.seen[k] = before + w;
  if (!p.pk[k] && p.seen[k] >= knowAt(p, k)) {
    p.pk[k] = true;
    notes.push({ know: k, p });
  } else if (!p.pk[k] && before < hintAt(p, k) && p.seen[k] >= hintAt(p, k)) notes.push({ hint: k, p });
  /* a breakthrough: a gifted player shows it straight away */
  if (!p.pk[k] && GR[p.pot[k]] >= 1.8 && R() < 0.04 * w) {
    p.pk[k] = true;
    notes.push({ brk: k, p });
  }
}
/* a session can teach a trait when the right focus meets the right player */
const TRAIN_TRAIT = {
  set: ['dead', 'sho'],
  shoot: ['rocket', 'sho'],
  pass: ['play', 'pas'],
  drib: ['show', 'drb']
};
function learnTrait(p, focus, f, notes) {
  const tt = TRAIN_TRAIT[focus];
  if (!tt) return;
  const [id, k] = tt;
  p.tr = p.tr || [];
  if (p.tr.some(t => t.id === id) || !TRAITS[id].ok(p) || p.tr.filter(t => !TRAITS[t.id].flaw).length >= 2)
    return;
  /* only after real practice, and mostly for the gifted */
  if ((p.seen[k] || 0) >= 8 && R() < 0.0015 * GR[p.pot[k]] ** 3 * f) {
    p.tr.push({ id, ev: TRAITS[id].need, found: { wk: G.week + 1, s: G.season, vs: 'the training ground' } });
    notes.push(`🌟 ${pName(p)} has become a <b>${TRAITS[id].n}</b> through all that work!`);
  }
}

function runSession() {
  const T = US(),
    plan = trainPlan(T),
    fo = FOCI.find(f => f.id === plan.focus),
    [, , mul, cost] = INTENS.find(i => i[0] === plan.int),
    pops = [],
    notes = [];
  let hurt = null;
  for (const p of T.squad) {
    addGrowth(p);
    if (p.inj > 0) continue;
    const pf = plan.pf.find(x => x.id === p.id),
      base =
        0.22 *
        mul *
        ageF(p.age) *
        (0.7 + 0.6 * p.ps.pro) *
        trainMul() *
        (p.age <= 21 && T.squad.some(q => q.ptype === 'vet' && q.pos === p.pos && !(q.inj > 0))
          ? PT_MENTOR
          : 1);
    if (p.pos === 'GK') {
      /* keeper work: shot-stopping every session, at the pace an outfield player's main stats get from a mix of
         drills; distribution comes with passing drills */
      for (const k of ['ref', 'rch', 'hnd']) {
        grow(p, k, base * GK_WORK * GR[p.pot[k]], pops);
        study(p, k, 1, notes);
      }
      if (fo.st.pas) {
        grow(p, 'dis', base * fo.st.pas * GR[p.pot.dis], pops);
        study(p, 'dis', 1, notes);
      }
    }
    for (const [k, w] of Object.entries(fo.st)) {
      if (p.pos === 'GK' && !GK_OUT.includes(k)) continue;
      grow(p, k, base * w * GR[p.pot[k]], pops);
      study(p, k, w, notes);
    }
    if (pf && p[pf.k] != null) {
      grow(p, pf.k, base * 1.2 * GR[p.pot[pf.k]], pops);
      study(p, pf.k, 1.2, notes);
    }
    p.sess = (p.sess || 0) + 1;
    learnTrait(p, plan.focus, mul, notes);
    p.fit = Math.max(25, p.fit - cost - (pf ? 3 : 0) - (plan.focus === 'fit' ? 3 : 0));
    /* hard sessions carry a small risk; tired legs make it bigger. One knock a week at most, never past the cap */
    if (
      plan.int === 'hard' &&
      !hurt &&
      !G.wkInj &&
      injured(T) < MAX_INJ &&
      R() < 0.006 * (1 + (100 - p.fit) / 40) * hardRisk() * (p.pkind === 'fragile' ? 2 : 1)
    )
      hurt = p;
  }
  hintSpot(T);
  if (plan.focus === 'tac') {
    const k = plan.style,
      b = T.fam[k];
    for (const s in T.fam) if (s !== k) T.fam[s] = Math.max(10, T.fam[s] - 1);
    T.fam[k] = Math.min(100, b + 8 * mul);
    notes.push(`${STYLES[k].name} familiarity ${Math.round(b)} → ${Math.round(T.fam[k])}.`);
  }
  if (hurt) {
    hurt.inj = medDays(injDays());
    G.wkInj = true;
    notes.push(`🩹 ${pName(hurt)} pulled up in training: out for ${hurt.inj} days.`);
  }
  return { title: `${fo.n} · ${plan.int}`, pops, ...trainReport(pops, notes) };
}
/* the session as a report: who grew, and what we learned about whom, one row per stat (best learners first) */
function trainReport(pops, notes) {
  const chip = p => ({ id: p.id, n: p.name });
  const grew = pops.map(([p, k]) => ({ ...chip(p), k }));
  for (const n of notes) if (n.brk) grew.unshift({ ...chip(n.p), k: n.brk, g: n.p.pot[n.brk], brk: 1 });
  const rows = {};
  for (const n of notes) {
    const k = n.know || n.hint || n.brk;
    if (!k) continue;
    const b = n.hint ? hintTier(n.p.pot[k]) : n.p.pot[k];
    (rows[k] = rows[k] || []).push({ ...chip(n.p), b });
  }
  /* known grades first, best first; then the hint tiers */
  const rank = b => (typeof b === 'number' ? 10 + b : -GR[b]);
  return {
    rep: {
      grew,
      rows: Object.entries(rows).map(([k, cs]) => ({ k, cs: cs.sort((x, y) => rank(x.b) - rank(y.b)) }))
    },
    notes: notes.filter(n => typeof n === 'string')
  };
}
/* a knock is a few days; sometimes a couple of weeks, rarely longer */
const injDays = () => {
  const x = R();
  return x < 0.6 ? ri(2, 5) : x < 0.9 ? ri(7, 12) : ri(14, 24);
};

/* ---------- days passing: recovery and injuries healing ---------- */
/* recovery per day: a share of what he is missing, so tired legs come back quicker than fresh ones */
const recovShare = p =>
  clamp(
    0.11 + (0.06 * p.sta) / 100 + 0.04 * p.ps.pro + (p.age < 24 ? 0.02 : 0) - Math.max(0, p.age - 30) * 0.008,
    0.06,
    0.25
  );
function passDays(n, notes) {
  for (const T of G.teams)
    for (const p of T.squad) {
      addGrowth(p);
      for (let d = 0; d < n; d++) p.fit = Math.min(100, p.fit + recovShare(p) * (100 - p.fit) + 1);
      if (p.inj > 0) {
        p.inj = Math.max(0, p.inj - n);
        if (!p.inj && T === US() && notes) notes.push(`💪 ${pName(p)} is fit again.`);
      }
    }
  scoutDays(n, notes);
}
/* the other clubs train too: a normal session's tiredness on Monday and Wednesday */
function otherClubsTrain() {
  G.teams.forEach((T, i) => {
    if (i) for (const p of T.squad) if (!p.inj) p.fit = Math.max(25, p.fit - 6);
  });
}

/* Monday or Wednesday: train or rest, then the next moment of the week */
function dayAction(kind) {
  if (G.day >= 2 || cupToday()) return;
  let res;
  if (kind === 'rest') {
    for (const p of US().squad) p.fit = Math.min(100, p.fit + 12);
    res = { title: 'Rest day', pops: [], notes: ['Feet up. Fitness recovers well.'] };
  } else res = runSession();
  otherClubsTrain();
  if (G.day === 1) cupWed();
  passDays(2, res.notes);
  res.day = DAYS[G.day];
  G.dayLog = (G.dayLog || []).concat([res2save(res)]);
  G.day++;
  save();
  renderHub();
}
/* keep the day's result small in the save: names and stats, not player objects */
const res2save = r => ({
  day: r.day,
  title: r.title,
  pops: r.pops.map(([p, k]) => `${nm(p)} +1 ${SN[k]}`),
  notes: r.notes,
  ...(r.rep ? { rep: r.rep } : {})
});
/* after the match: back to Monday */
function weekOver() {
  G.day = 0;
  G.dayLog = [];
  G.wkInj = false;
  passDays(2);
}

/* ---------- injuries in a match: a hard knock can leave a player limping ---------- */
function matchInjury(m) {
  if (m.gk || m.inj || (M.injT && M.injT[m.ti])) return;
  const T = m.ti === 0 ? US() : G.teams.find(t => t.name === M.teams[m.ti].name);
  if (!T || injured(T) >= MAX_INJ) return;
  if (R() < 0.035 * (1 + (100 - m.p.fit) / 60 + 0.4 * tiredOf(m)) * (m.p.pkind === 'fragile' ? 2 : 1)) {
    m.inj = true;
    m.injAt = M.t;
    /* he stays down for a while before he tries to carry on */
    m.stun = Math.max(m.stun, 3);
    (M.injT = M.injT || [0, 0])[m.ti] = 1;
    say(`${m.p.name} is down and holding his leg. That looks painful.`, '🩹');
  }
}
/* after the final whistle: the limping players are out for a while */
function settleInjuries() {
  for (const m of [...M.ms, ...(M.sent || []), ...(M.subOff || [])])
    if (m.inj) {
      /* every quarter of an hour he plays on makes it a day longer */
      const on = Math.max(0, (m.off || M.t) - (m.injAt || 0)) * MPS,
        days = injDays() + 2 + Math.floor(on / 15);
      m.p.inj = m.ti === 0 ? medDays(days) : days;
      if (m.ti === 0) (M.disc2 = M.disc2 || []).push(`🩹 ${nm(m.p)} is out for ${m.p.inj} days.`);
    }
}
/* before kick-off: an injured player can't start, nor one suspended for this competition;
   the best fit from the bench takes his place */
function benchInjured(T, comp = 'lg') {
  const sl = FORM[T.tactic.form],
    out = p => !avail(p, comp);
  for (let i = 0; i < 11; i++) {
    if (!out(T.squad[i])) continue;
    let bj = -1,
      bv = -1;
    for (let j = 11; j < T.squad.length; j++) {
      const q = T.squad[j];
      if (out(q)) continue;
      const v = rateAt(q, sl[i]) * (1 + 2 * comfAt(q, sl[i]));
      if (v > bv) {
        bv = v;
        bj = j;
      }
    }
    if (bj >= 0) [T.squad[i], T.squad[bj]] = [T.squad[bj], T.squad[i]];
  }
}

/* ---------- suspensions: a red card means missing the next league match, a straight red two;
   a third league booking means one, and the count starts again. Friendlies don't count ---------- */
const BAN_YELLOWS = 3,
  BAN_RED = 1,
  BAN_STRAIGHT = 2,
  /* the other matches are only results: their cards are rolled per player in the XI */
  AI_YELLOW = 0.055,
  AI_RED = 0.012;
function pById(id) {
  for (const T of G.teams) {
    const p = T.squad.find(q => q.id === id);
    if (p) return p;
  }
  return null;
}
function booked(p, red, straight, notes) {
  if (!p) return;
  if (red) {
    p.ban = (p.ban || 0) + (straight ? BAN_STRAIGHT : BAN_RED);
    notes && notes.push(`🟥 ${nm(p)} is suspended for the next ${p.ban > 1 ? `${p.ban} matches` : 'match'}.`);
    return;
  }
  p.yc = (p.yc || 0) + 1;
  if (p.yc >= BAN_YELLOWS) {
    p.yc = 0;
    p.ban = (p.ban || 0) + 1;
    notes && notes.push(`🟨 That's a third booking for ${nm(p)}. He misses the next match.`);
  }
}
/* after a league round: everyone banned has now sat out a match, then this round's cards are counted */
function leagueCards(cards, others) {
  for (const T of G.teams) for (const p of T.squad) if (p.ban > 0) p.ban--;
  const reds = new Set(cards.filter(c => c.red).map(c => c.id));
  for (const c of cards) {
    if (!c.red && reds.has(c.id)) continue; /* his yellows that led to a red don't add up */
    const p = pById(c.id);
    booked(p, c.red, c.straight, US().squad.includes(p) ? (M.disc2 = M.disc2 || []) : null);
  }
  for (const T of others)
    for (const p of T.squad.slice(0, 11)) {
      if (R() < AI_RED) booked(p, true, R() < 0.4);
      else if (R() < AI_YELLOW) booked(p, false);
    }
}

/* ---------- season's end: everyone a year older; the other clubs' players grow, the old ones fade ---------- */
function ageSquads() {
  G.teams.forEach((T, i) => {
    /* a club already above its level grows less: the league keeps its shape over the years */
    const slow = i && T.lvl ? clamp(1 - (rating(T) - aimOf(T)) * 0.25, 0.3, 1.2) : 1;
    T.squad.forEach(p => {
      addGrowth(p);
      p.age++;
      if (i)
        for (const k of STATS) {
          if (GK_STATS.includes(k) && p.pos !== 'GK') continue;
          grow(p, k, 1.6 * slow * GR[p.pot[k]] * ageF(p.age) * (0.6 + 0.8 * R()));
        }
      /* a veteran's legs go faster than most */
      if (p.ptype === 'vet') {
        p.pac = Math.max(10, p.pac - ri(1, 3));
        p.sta = Math.max(10, p.sta - ri(1, 2));
      }
      if (p.age >= 31) {
        const f = p.age - 30;
        p.pac = Math.max(10, p.pac - ri(1, 1 + f));
        p.sta = Math.max(10, p.sta - ri(0, 1 + f));
        for (const k of ['sho', 'pas', 'tac', 'drb', 'str'])
          if (R() < 0.12 * f) p[k] = Math.max(10, p[k] - 1);
      }
    });
  });
}

/* ---------- the hub: the week strip and today's moment ---------- */
function weekStrip() {
  return `<div class="wk">${DAYS.map(
    (d, i) =>
      `<div class="wkd${i === G.day ? ' on' : i < G.day ? ' done' : ''}"><b>${d.slice(0, 3)}</b><span>${
        i < G.day
          ? G.dayLog[i]
            ? esc(G.dayLog[i].title)
            : '✓'
          : i === 2
            ? G.pre > 0
              ? 'Friendly'
              : 'Match'
            : i === 1 && cupWeek() && ourTie()
              ? 'Cup tie'
              : 'Train or rest'
      }</span></div>`
  ).join('')}</div>`;
}
const TIER_B = ['↑↑', '↑', '–', '↓'];
/* one chip: the player's sprite, surname and a badge (grade letter or learning tier) */
function repChip(c, badge, cls) {
  const p = US().squad.find(q => q.id === c.id);
  return `<span class="rc ${cls}"${p ? ` data-pid="${c.id}"` : ''}>${p ? `<img src="${sprURL(US(), p)}" alt="">` : ''}${esc(c.n)}<b>${badge}</b></span>`;
}
function reportHTML(r) {
  const { grew, rows } = r.rep,
    g = grew.length
      ? `<div class="rh">Grew today</div><div class="rcs">${grew
          .map(c => (c.brk ? repChip(c, `✨ ${AB[c.k]} ${c.g}`, 'brk') : repChip(c, `+1 ${AB[c.k]}`, 'up')))
          .join('')}</div>`
      : '',
    l = rows.length
      ? `<div class="rh">What we're learning about them</div>${rows
          .map(
            ({ k, cs }) =>
              `<div class="rrow"><span class="rk">${capS(SN[k])}</span><div class="rcs">${cs
                .map(c =>
                  typeof c.b === 'number' ? repChip(c, TIER_B[c.b], 't' + c.b) : repChip(c, c.b, 'known')
                )
                .join('')}</div></div>`
          )
          .join(
            ''
          )}<div class="rleg"><b class="t0">↑↑</b> quick <b class="t1">↑</b> good <b class="t2">–</b> steady <b class="t3">↓</b> slow learner · <b class="known">S</b> grade known · tap a player for his card</div>`
      : '';
  return `<div class="res rep"><div class="rt"><b>Training report</b><span>${r.day} · ${esc(r.title)}</span></div>${g}${l}${r.notes.map(n => `<div class="rn">${n}</div>`).join('')}</div>`;
}
function dayResultHTML(r) {
  if (!r) return '';
  if (r.rep) return reportHTML(r);
  return `<div class="res"><b>${r.day}: ${esc(r.title)}</b>${r.pops.length ? `<div class="pops">${r.pops.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${r.notes.map(n => `<div>${n}</div>`).join('')}</div>`;
}
function renderDay(el) {
  if (G.day === 0) friendlyOffer();
  const T = US(),
    plan = trainPlan(T),
    fo = FOCI.find(f => f.id === plan.focus),
    tired = T.squad.slice(0, 11).filter(p => p.fit < 70).length,
    inj = T.squad.filter(p => p.inj > 0);
  el.innerHTML = `${weekStrip()}
 <div class="rowl"><span>${DAYS[G.day]} · ${G.pre > 0 ? `Pre-season ${PRE_WEEKS - G.pre + 1}` : `Week ${G.week + 1}`}</span><span>${inj.length ? `🩹 ${inj.length} injured` : ''}</span></div>
 <p class="note" style="margin:6px 0">Plan: <b>${fo.n}</b>${plan.focus === 'tac' ? ` (${STYLES[plan.style].name})` : ''}, ${plan.int}${plan.pf.length ? `, ${plan.pf.length} personal focus` : ''}. Change it under Training.${tired ? ` ${tired} of your XI are below 70 fitness.` : ''}</p>
 <div class="seg"><button class="go" id="dTrain" style="flex:2">Train ▶</button><button id="dRest" style="flex:1">Rest</button></div>
 ${cupLine()}${friendlyCard()}${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
