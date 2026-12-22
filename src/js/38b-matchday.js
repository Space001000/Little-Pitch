/* ---------- match day: substitutions, touchline shouts, friendlies ---------- */

/* ----- substitutions: three in a league match, five in a friendly ----- */
const subsMax = () => (M.friendly ? 5 : 3);
const teamOf = ti => (ti === 0 ? US() : M.oppT);
function makeSub(m, pIn) {
  const T = teamOf(m.ti),
    pOut = m.p;
  persona(pIn);
  (M.subOff = M.subOff || []).push({ p: pOut, fit: m.fit, ti: m.ti, gk: m.gk, on: m.on, off: M.t });
  M.subs[m.ti]++;
  /* the squad list follows: the new man takes the old one's slot */
  const i = T.squad.indexOf(pOut),
    j = T.squad.indexOf(pIn);
  if (i >= 0 && j >= 0) [T.squad[i], T.squad[j]] = [T.squad[j], T.squad[i]];
  if (M.ball.owner === m) M.ball.owner = null;
  Object.assign(m, {
    p: pIn,
    on: M.t,
    cap: false,
    fit: pIn.fit,
    inj: false,
    yel: false,
    stun: 0,
    spark: null,
    sparkCD: 0,
    skill: null,
    carry: null,
    run: 0,
    cf: comfort(npFit(pIn.np, m.sl)) + (m.ti === M.home ? M.lift || 0 : 0)
  });
  say(`🔁 Substitution: ${pIn.name} comes on for ${pOut.name}.`, m.ti === 0);
  giveArmband();
}
/* who is free to come on: on the bench, not injured, not already used */
const benchOf = ti => {
  const T = teamOf(ti),
    on = new Set(M.ms.map(m => m.p)),
    off = new Set((M.subOff || []).map(s => s.p));
  return T.squad.filter(
    p =>
      !on.has(p) && !off.has(p) && !(p.inj > 0) && !banned(p, M.comp) && !(M.sent || []).some(s => s.p === p)
  );
};
/* the other bench: tired or limping players make way from the hour mark, the best fit for the slot comes on */
function aiSubs() {
  const ti = 1,
    mn = M.t * MPS;
  if (M.subs[ti] >= subsMax() || mn < 55 || M.state !== 'play' || M.rs || M.cele || M.walk) return;
  if (M.aiSubT && mn < M.aiSubT) return;
  let worst = null;
  for (const m of M.ms) {
    if (m.ti !== ti || m.gk) continue;
    const need = m.inj ? 100 : m.fit < 58 ? 60 - m.fit : 0;
    if (need > 0 && (!worst || need > worst[1])) worst = [m, need];
  }
  M.aiSubT = mn + 6;
  if (!worst) return;
  const m = worst[0],
    bench = benchOf(ti);
  let best = null,
    bv = -1;
  for (const p of bench) {
    if (p.pos === 'GK') continue;
    const v = rateAt(p, m.sl) * (1 + 2 * comfort(npFit(p.np, m.sl)));
    if (v > bv) {
      bv = v;
      best = p;
    }
  }
  if (best) makeSub(m, best);
}

/* the subs panel, in a modal: the match waits while you choose */
let subSel = null;
function subsHTML() {
  const left = subsMax() - M.subs[0],
    on = M.ms.filter(m => m.ti === 0),
    bench = benchOf(0);
  const fitTag = f =>
    `<span class="fit"><i style="width:${f}%;background:${fitCol(f)}"></i></span> ${Math.round(f)}`;
  return `<h2 style="margin-top:0">Substitutions</h2><p class="note">${left} of ${subsMax()} left. Pick a player on the pitch, then one from the bench.</p>
 <div class="subcols"><div><h3>On the pitch</h3>${on
   .map(
     m =>
       `<button class="opt subp${subSel === m ? ' on' : ''}" data-son="${M.ms.indexOf(m)}" ${left ? '' : 'disabled'}><b>${pName(m.p)}</b><span>${m.sl[2]} · ${m.p.np}${m.inj ? ' · 🩹 limping' : ''}${m.yel ? ' · <span class="crd"></span>' : ''}</span><span>${fitTag(m.fit)}</span></button>`
   )
   .join('')}</div><div><h3>Bench</h3>${
   bench.length
     ? bench
         .map(
           p =>
             `<button class="opt subp" data-sin="${p.id}" ${left && subSel ? '' : 'disabled'}><b>${pName(p)}</b><span>${p.np} · ${subSel ? rateAt(p, subSel.sl) : best(p)} in that slot</span><span>${fitTag(p.fit)}</span></button>`
         )
         .join('')
     : '<p class="note">Nobody left on the bench.</p>'
 }</div></div><button class="go" id="subX" style="margin-top:12px">Back to the match ▶</button>`;
}
function openSubs() {
  if (!M || M.state === 'ft' || M.replay) return;
  subSel = null;
  M.paused = true;
  openModal(subsHTML());
}

/* ----- touchline shouts: a nudge for about ten minutes ----- */
const SHOUTS = {
  push: ['Push up!', 'The lads push up and press higher.'],
  calm: ['Calm it down', 'Keep the ball, no silly risks.'],
  wide: ['Get it wide!', 'Look for the wingers and the crosses.'],
  shoot: ['Shoot more!', "Don't be shy: have a go from range."]
};
function shout(k) {
  if (!M || M.state !== 'play') return;
  const mn = M.t * MPS;
  if (M.shout && mn < M.shout.from + 4) return;
  M.shout = { k, from: mn, until: mn + 10 };
  /* pushing up is a mentality change; calming down the other way */
  const base = US().tactic.ment;
  M.teams[0].tactic.ment = k === 'push' ? Math.min(2, base + 1) : k === 'calm' ? Math.max(0, base - 1) : base;
  say(`📣 ${SHOUTS[k][0]} ${SHOUTS[k][1]}`, true);
  shoutUI();
}
function shoutTick() {
  if (M.shout && M.t * MPS >= M.shout.until && !M.shout.done) {
    M.shout.done = true;
    M.teams[0].tactic.ment = US().tactic.ment;
    shoutUI();
  }
}
/* how a shout tilts the choices of our players */
function shoutBias(m, o, D) {
  if (m.ti !== 0 || !M.shout || M.shout.done) return 0;
  const k = M.shout.k;
  if (k === 'shoot' && o.k === 'shoot') return D < 30 ? 0.016 : 0;
  if (k === 'wide') {
    if (o.kind === 'cross') return 0.012;
    if (o.k === 'pass' && o.t && wideSlot(o.t)) return 0.006;
  }
  if (k === 'calm') {
    if (o.kind === 'through' || o.kind === 'long' || o.kind === 'cross') return -0.01;
    if (o.k === 'shoot' && D > 20) return -0.008;
    if (o.k === 'pass') return 0.004;
  }
  if (k === 'push' && o.k === 'drib' && Math.cos(o.a) * dir(m.ti) > 0.3) return 0.005;
  return 0;
}
function shoutUI() {
  const el = $('#shouts');
  if (!el || !M) return;
  const mn = M.t * MPS,
    cool = M.shout && mn < M.shout.from + 4;
  el.querySelectorAll('[data-sh]').forEach(b => {
    b.setAttribute('aria-pressed', !!(M.shout && !M.shout.done && M.shout.k === b.dataset.sh));
    b.disabled = M.state !== 'play' || !!cool || !!M.so;
  });
  const sb = $('#subBtn');
  if (sb) {
    sb.textContent = `🔁 Subs (${subsMax() - M.subs[0]})`;
    sb.disabled = M.state === 'ft' || !!M.so || M.subs[0] >= subsMax();
  }
}

/* ----- friendlies: now and then a local club asks for a game on Wednesday. Once we're out of the cup
   some of its Wednesdays are free for one too ----- */
const FR_WEEKS = [6],
  FR_CUP_WEEKS = [4, 8];
const FR_LINES = [
  'fancy a kickabout on Wednesday!',
  'are asking for a friendly on Wednesday. Their fans would love it.',
  "want a game on Wednesday. They're short of matches this month.",
  'have no fixture this Wednesday and would like to come over.'
];
function friendlyOffer() {
  cupReady();
  if (!FR_WEEKS.includes(G.week) && !(FR_CUP_WEEKS.includes(G.week) && !ourTie())) return;
  if (G.fr && G.fr.wk === G.week && (G.fr.s || G.season) === G.season) return;
  const [T, x] = pick(localClubs());
  autoPick(T, 'fr');
  G.fr = { wk: G.week, s: G.season, x, state: 'offer', line: pick(FR_LINES) };
  save();
}
/* the club behind an offer (offers in older saves carried a whole team) */
const frTeam = f => (f.x != null ? G.ext[f.x] : f.team);
const frToday = () => G.fr && G.fr.wk === G.week && G.fr.state === 'yes' && G.day === 1;
function friendlyCard() {
  const f = G.fr;
  if (!f || f.wk !== G.week) return '';
  if (f.state === 'offer' && G.day === 0)
    return `<div class="res fr"><b>📨 ${esc(frTeam(f).name)}</b> ${esc(f.line)}<br><small>A local side from outside the league. Good for morale. Young players grow from the minutes, and it keeps the bench patient. It costs fitness like a real match.</small><div class="seg" style="margin-top:8px"><button class="go" id="frYes" style="flex:1">Accept</button><button id="frNo" style="flex:1">No thanks</button></div></div>`;
  if (f.state === 'yes' && G.day === 0)
    return `<div class="res fr">🤝 Friendly against <b>${esc(frTeam(f).name)}</b> on Wednesday.</div>`;
  return '';
}
function friendlyDay(el) {
  const f = G.fr;
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Wednesday · Friendly</span><span></span></div>
 <div class="vs">${badgeH(frTeam(f))}<h2>${esc(frTeam(f).name)}</h2></div>
 <p class="note" style="margin:6px 0">A local side from outside the league. Pick your eleven under Squad: a good chance to give the bench some minutes. Five substitutions allowed.</p>
 <div class="seg"><button class="go" id="kickF" style="flex:2">Kick off ▶</button><button id="frSkip" style="flex:1">Call it off, rest</button></div>
 ${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
/* after a friendly: on to Saturday; a good result lifts the mood */
function friendlyOver() {
  G.fr.state = 'played';
  const won = M.score[0] > M.score[1],
    lost = M.score[0] < M.score[1];
  for (const p of US().squad) p.form = clamp((p.form || 0) + (won ? 0.08 : lost ? -0.03 : 0.03), -1, 1);
  otherClubsTrain();
  cupWed();
  passDays(2);
  G.dayLog = (G.dayLog || []).concat([
    {
      day: 'Wednesday',
      title: `Friendly ${M.score[0]}–${M.score[1]}`,
      pops: [],
      notes: [
        won
          ? 'A win lifts the mood in the squad.'
          : lost
            ? 'A loss, but only a friendly.'
            : 'A decent run-out.'
      ]
    }
  ]);
  G.day = 2;
}
