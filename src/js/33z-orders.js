/* ---------- orders on an opponent: man-mark him, or double up on him ----------
   m.man is the opponent this player follows wherever he goes; m.dbl the one he helps against, in front of
   him while a team-mate marks from behind. Either team can use them. Without orders nothing here runs. */
function giveOrder(m, q, kind) {
  m.man = kind === 'mark' ? q : null;
  m.dbl = kind === 'double' ? q : null;
}
/* an order ends when either man leaves the pitch */
function dropOrders(gone) {
  gone.man = gone.dbl = null;
  for (const m of M.ms) {
    if (m.man === gone) m.man = null;
    if (m.dbl === gone) m.dbl = null;
  }
}
/* who suits the job: a good tackler who can keep up and reads the game; not the full-back on the other side */
const markWorth = (p, sl, q) =>
  p.tac * 0.5 +
  p.pac * 0.35 +
  p.str * 0.15 +
  12 * p.aw -
  25 * Math.abs(sl[1] - (1 - q.sl[1])) -
  (sl[2] === 'DF' ? 0 : 6);
/* men: [{p, sl}] of our side, q: {p, sl} of theirs */
const markersFor = (men, q) =>
  men
    .filter(m => m.sl[2] === 'DF' || m.sl[3] === 'DM' || (m.sl[2] === 'MF' && q.sl[2] !== 'FW'))
    .sort((a, c) => markWorth(c.p, c.sl, q) - markWorth(a.p, a.sl, q));
/* the helper is a midfielder: the holding one if there is one, else the best tackler */
const helperFor = men =>
  men
    .filter(m => m.sl[2] === 'MF')
    .sort((a, c) => (c.sl[3] === 'DM' ? 30 : 0) + c.p.tac - (a.sl[3] === 'DM' ? 30 : 0) - a.p.tac)[0] || null;
/* where the marker goes: between his man and our goal, close, wherever that takes him.
   Against a quicker man a sharp defender leaves a little more room, so a ball over the top doesn't kill him */
function manMark(m, poss) {
  const q = m.man,
    b = M.ball,
    P = PREF.plan,
    gx = ownGX(m.ti),
    ours = poss === m.ti,
    d = hyp(gx - q.x, PH / 2 - q.y) || 1,
    slow = clamp((q.p.pac - m.p.pac) / 100, 0, 0.6),
    gap =
      P.manGap +
      (1 - m.p.aw) * 1.2 +
      slow * P.manCushion * m.p.aw * (b.recv === q ? 0.5 : 1) +
      (ours ? 3 : 0),
    look = 0.4 * m.p.aw;
  m.mark = q;
  let x = q.x + q.vx * look + ((gx - q.x) / d) * gap,
    y = q.y + q.vy * look + ((PH / 2 - q.y) / d) * gap + clamp(b.y - q.y, -1, 1) * 0.4;
  /* with the ball ours he stays near his man, but not up in their half */
  const hi = M.line[m.ti] + 10;
  if (ours && fx(x, m.ti) > hi) x = fx(hi, m.ti);
  m.tx = clamp(x, 2, PW - 2);
  m.ty = clamp(y, 1, PH - 1);
  m.spd = hyp(m.tx - m.x, m.ty - m.y) > 1.5 ? 1 : 0.75;
  m.rt = 0.12 + (1 - m.p.aw) * 0.25;
}
/* the helper: on the ball side of the man, cutting out the pass to him; with the ball ours he stays home */
function doubleUp(m, poss) {
  const q = m.dbl,
    b = M.ball;
  if (poss === m.ti) {
    const [ax, ay] = anchor(m),
      lo = fx(ax, m.ti) - PREF.plan.dblBack;
    m.tx = fx(Math.max(lo, M.line[m.ti] + 4), m.ti);
    m.ty = ay;
    m.spd = 0.6;
  } else {
    const d = hyp(b.x - q.x, b.y - q.y) || 1;
    m.tx = clamp(q.x + q.vx * 0.3 + ((b.x - q.x) / d) * Math.min(3, d * 0.5), 2, PW - 2);
    m.ty = clamp(q.y + q.vy * 0.3 + ((b.y - q.y) / d) * Math.min(3, d * 0.5), 1, PH - 1);
    m.spd = hyp(m.tx - m.x, m.ty - m.y) > 3 ? 1 : 0.7;
  }
  m.rt = 0.2 + (1 - m.p.aw) * 0.4;
}
