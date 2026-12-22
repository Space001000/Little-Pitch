/* ---------- match day: substitutions, friendlies ---------- */

/* ----- substitutions: three in a league match, five in a friendly ----- */
const subsMax = () => (M.friendly ? 5 : 3);
const teamOf = ti => (ti === 0 ? US() : M.oppT);
/* A change is asked for first (M.wait): the new man walks out of the dugout to the near touchline and
   stands there until the next dead ball, then runs on while the other one walks off. The squad list never
   changes, so after the match the line-up is what it was at kick-off.
   Men on the touchline or on their way off (M.side) are only drawn: the match itself doesn't know them. */
const SUB_Y = PH + 1.6,
  SUB_OUT = PH + 11,
  SUB_X = ti => PW / 2 + (ti ? 6 : -6);
const waiting = ti => (M.wait || []).filter(w => w.ti === ti);
const subsLeft = ti => subsMax() - M.subs[ti] - waiting(ti).length;
/* a man beside the pitch: looks like a player, walks where he is sent */
function sideMan(base, p, x, y, tx, ty, v) {
  return {
    ...base,
    p,
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    tx,
    ty,
    v,
    stun: 0,
    stag: 0,
    dive: 0,
    slide: 0,
    an: null,
    spark: null,
    skill: null,
    head: false,
    cap: false
  };
}
function askSub(m, pIn) {
  if (subsLeft(m.ti) <= 0 || (M.wait || []).some(w => w.m === m || w.p === pIn)) return false;
  persona(pIn);
  const x = SUB_X(m.ti) + (m.ti ? 1 : -1) * 2.2 * waiting(m.ti).length,
    s = sideMan(m, pIn, x + (m.ti ? 2 : -2), SUB_OUT, x, SUB_Y, 2.6);
  s.inj = false;
  (M.wait = M.wait || []).push({ m, p: pIn, ti: m.ti, s });
  (M.side = M.side || []).push(s);
  return true;
}
/* called back before he got on: he goes and sits down again */
function dropSub(w) {
  M.wait.splice(M.wait.indexOf(w), 1);
  w.s.ty = SUB_OUT;
  w.s.gone = true;
}
function makeSub(m, pIn) {
  const pOut = m.p,
    /* goals already on tape keep the man who was there */
    old = { ...m };
  for (const g of M.scorers) if (g.clip) g.clip.ms = g.clip.ms.map(q => (q === m ? old : q));
  M.rec = [];
  persona(pIn);
  (M.subOff = M.subOff || []).push({
    p: pOut,
    fit: m.fit,
    fit0: m.fit0,
    ti: m.ti,
    gk: m.gk,
    sl: m.sl,
    on: m.on,
    off: M.t,
    inj: m.inj,
    injAt: m.injAt
  });
  M.subs[m.ti]++;
  dropOrders(m);
  if (M.ball.owner === m) M.ball.owner = null;
  Object.assign(m, {
    p: pIn,
    on: M.t,
    cap: false,
    fit: legsAt(pIn),
    fit0: legsAt(pIn),
    sup: M.t * MPS >= 60,
    inj: false,
    yel: false,
    stun: 0,
    an: null,
    spark: null,
    sparkCD: 0,
    skill: null,
    carry: null,
    run: 0,
    ins: null,
    cf: comfAt(pIn, m.sl) + (m.ti === M.home ? M.lift || 0 : 0) + superOn(pIn, M.t * MPS)
  });
  say(`${pIn.name} comes on for ${pOut.name}.`, '🔁');
  giveArmband();
  planSubbed(pOut);
  return old;
}
/* the change itself, on the pitch: one runs on from the line, the other makes his way off */
function doSub(w) {
  const m = w.m,
    old = makeSub(m, w.p),
    s = w.s;
  M.wait.splice(M.wait.indexOf(w), 1);
  M.side.splice(M.side.indexOf(s), 1);
  const o = sideMan(old, old.p, m.x, m.y, SUB_X(m.ti) + (m.ti ? 3 : -3), SUB_OUT, old.inj ? 3 : 5.2);
  o.gone = true;
  M.side.push(o);
  Object.assign(m, { x: s.x, y: PH + 0.8, px: s.x, py: PH + 0.8, vx: 0, vy: -1 });
}
/* every step: the men beside the pitch walk, and at a dead ball the ones who are ready get on */
function subTick() {
  const side = M.side;
  if (!side || !side.length) return;
  for (let i = side.length - 1; i >= 0; i--) {
    const s = side[i],
      d = hyp(s.tx - s.x, s.ty - s.y),
      v = d < 0.15 ? 0 : Math.min(s.v, d * 4);
    s.px = s.x;
    s.py = s.y;
    s.vx = d ? ((s.tx - s.x) / d) * v : 0;
    s.vy = d ? ((s.ty - s.y) / d) * v : 0;
    s.x += s.vx * DT;
    s.y += s.vy * DT;
    s.ph += v * DT * 2.4;
    if (Math.abs(s.vx) > 0.4) s.face = Math.sign(s.vx);
    if (!s.gone && !s.said && d < 0.4) {
      s.said = true;
      say(`${s.p.name} is stripped and ready to come on.`, false, true);
    }
    if (s.gone && s.y > SUB_OUT - 0.4) side.splice(i, 1);
  }
  const rs = M.rs,
    open = rs ? rs.type !== 'pen' && rs.t < 1.5 : M.walk && !(M.recTail > 0);
  for (const w of [...(M.wait || [])]) {
    if (!M.ms.includes(w.m)) {
      dropSub(w);
      continue;
    }
    /* he has to be at the line, and nobody goes off while he is taking the dead ball */
    if (!open || Math.abs(w.s.y - SUB_Y) > 0.4 || (rs && rs.taker === w.m)) continue;
    doSub(w);
  }
  /* play waits a little for the man going off */
  if (rs && side.some(s => s.gone && s.y < PH)) rs.min = Math.max(rs.min, Math.min(rs.t + 0.1, 6));
}
/* in the dressing room everything happens at once */
function subsAtBreak() {
  for (const w of [...(M.wait || [])]) if (M.ms.includes(w.m)) makeSub(w.m, w.p);
  M.wait = [];
  M.side = [];
}
/* who is free to come on: on the bench, not injured, not already used or waiting */
const benchOf = ti => {
  const T = teamOf(ti),
    on = new Set([...M.ms.map(m => m.p), ...(M.wait || []).map(w => w.p)]),
    off = new Set((M.subOff || []).map(s => s.p));
  return T.squad.filter(
    p =>
      !on.has(p) && !off.has(p) && !(p.inj > 0) && !banned(p, M.comp) && !(M.sent || []).some(s => s.p === p)
  );
};
/* the best man on the bench for a place on the pitch */
function subFor(m) {
  let b = null,
    bv = -1;
  for (const p of benchOf(m.ti)) {
    if ((p.pos === 'GK') !== !!m.gk) continue;
    const v = rateAt(p, m.sl) * (1 + 2 * comfAt(p, m.sl));
    if (v > bv) {
      bv = v;
      b = p;
    }
  }
  return b;
}
/* the other bench: a hurt player comes off right away, tired ones make way from the hour mark */
function aiSubs() {
  const ti = 1,
    mn = M.t * MPS;
  if (subsLeft(ti) <= 0 || M.state !== 'play' || M.rs || M.cele || M.walk) return;
  const hurt = M.ms.find(m => m.ti === ti && m.inj && !m.gk && !(M.wait || []).some(w => w.m === m));
  if (!hurt && (mn < 55 || (M.aiSubT && mn < M.aiSubT))) return;
  let worst = hurt ? [hurt, 100] : null;
  if (!worst)
    for (const m of M.ms) {
      if (m.ti !== ti || m.gk || (M.wait || []).some(w => w.m === m)) continue;
      const need = m.fit < 52 ? 60 - m.fit : 0;
      if (need > 0 && (!worst || need > worst[1])) worst = [m, need];
    }
  if (!hurt) M.aiSubT = mn + 6;
  const best = worst && subFor(worst[0]);
  if (best) askSub(worst[0], best);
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
 ${planBtn(frTeam(f))}<div class="seg"><button class="go" id="kickF" style="flex:2">Kick off ▶</button><button id="frSkip" style="flex:1">Call it off, rest</button></div>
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
