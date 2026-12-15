/* ---------- headers in open play: flick-ons, knock-downs, headed passes, and defenders heading it to a team-mate ----------
   A player who wins a high ball doesn't always bring it down. Under pressure, or when it's above his chest, he
   often heads it on: into a runner's path, down to a team-mate arriving short, or simply forward. In the box,
   from a cross, a striker at a bad angle may head it back across goal. All of it is a choice, weighed like a
   pass; strong, tall and aerial players do it more and better. */
const HEAD_H = 1.2; // the ball has to be at least this high (m) to be headed rather than controlled
/* how well he heads a ball where he wants it, 0..1 */
const headQ = m =>
  clamp(
    0.3 * (m.p.str / 100) +
      0.25 * (m.p.pas / 100) +
      0.15 * (tecOf(m.p) / 100) +
      0.15 * m.p.ps.cmp +
      (m.p.tall ? 0.08 : 0) +
      (has(m.p, 'aerial') ? 0.15 : 0),
    0,
    1
  );
/* the header itself: soft or firm, and never quite as exact as a pass with the foot */
function headBall(m, tx, ty, recv, style) {
  const b = M.ball,
    opp = nearOpp(m),
    press = opp ? d2(opp, m) : 9,
    q = headQ(m),
    err = (1 - q) * 0.45 + (press < 2 ? 0.12 : 0),
    D0 = Math.max(2, hyp(tx - b.x, ty - b.y)),
    D = D0 * rnd(0.85, 1.12 + 0.1 * (1 - q)),
    an = Math.atan2(ty - b.y, tx - b.x) + rnd(-err, err);
  tx = clamp(b.x + Math.cos(an) * D, -3, PW + 3);
  ty = clamp(b.y + Math.sin(an) * D, -3, PH + 3);
  emit('pass', { m, tx, ty, recv, kind: 'head', style });
  const vh = style === 'flick' ? 2.6 : style === 'down' ? 0.4 : 1.8;
  launch(b, b.x, b.y, tx, ty, groundV(Math.max(1, D - 2), 1.5) * (style === 'down' ? 0.8 : 0.95), vh, 0);
  b.h = Math.max(1.5, Math.min(2.1, b.h));
  b.owner = null;
  b.last = m;
  b.lastT = M.t;
  b.recv = recv;
  b.cross = b.cut = b.whip = false;
  b.pq = 0.35 + 0.35 * q;
  b.land = null;
  b.defl = null;
  b.kid++;
  M.pass = { m, t: M.t };
  m.head = false;
  m.cd = 0.3;
}
/* who he could head it to: free-ish team-mates a header can reach, forward ones preferred */
function headTargets(m, minD, maxD) {
  const ti = m.ti,
    out = [];
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.gk || t.stun > 0) continue;
    const d = d2(t, m);
    if (d < minD || d > maxD) continue;
    const o = nearOpp(t),
      fr = Math.min(o ? d2(o, t) : 9, 6) / 6,
      fwd = (t.x - m.x) * dir(ti);
    out.push({ t, d, fr, fwd });
  }
  return out;
}
/* he's won a high ball in open play: head it on, or (returns false) bring it down / go for goal */
function headPlay(m, mine, fromCross) {
  const b = M.ball,
    P = PREF.head;
  if (m.gk || b.h < HEAD_H) return false;
  const opp = nearOpp(m),
    press = opp ? d2(opp, m) : 9,
    gx = oppGX(m.ti),
    D = hyp(gx - m.x, PH / 2 - m.y),
    aw = m.p.aw,
    love = has(m.p, 'aerial') || m.p.tall ? P.aerialUp : 0;
  /* in the box from our own cross: a header at goal, unless the angle is poor and a team-mate is better placed */
  if (fromCross && mine) {
    if (D >= 16) return false;
    const poor = Math.abs(m.y - PH / 2) > 6 || D > 10;
    if (!poor) return false;
    const kd = [];
    for (const c of headTargets(m, 3, 12)) {
      const dg = hyp(gx - c.t.x, PH / 2 - c.t.y);
      if (dg > 12 || dg > D - 2) continue;
      const v = c.fr * (1 - dg / 14);
      if (v >= 0.25) kd.push({ k: 'pass', kind: 'pass', t: c.t, v });
    }
    if (!kd.length || R() > P.knockDown * (0.6 + 0.4 * aw)) return false;
    const best = sideChoose(m, kd, press).t;
    headBall(m, ...aimAt(m, best, 0.3), best, 'down');
    if (chat() || R() < 0.5)
      say(pick([`${m.p.name} heads it back across goal!`, `${m.p.name} nods it back for ${best.p.name}!`]));
    return true;
  }
  if (fromCross) return false;
  /* head it, or bring it down? */
  const want = (press < 2.2 ? P.contested : b.h > 1.6 ? P.tooHigh : P.easy) + love;
  if (R() > want) return false;
  /* the options: a flick into a runner's path, a knock-down to someone close, a header to a free team-mate */
  const opts = [];
  for (const c of headTargets(m, 3, 16)) {
    const t = c.t;
    let v = c.fr * P.free + (c.fwd / 10) * P.forward;
    const s = seenAs(m, t);
    if (s.run > 0 && c.fwd > 2) {
      /* flick it on ahead of him */
      const lead = 4 + 2 * (runSpd(t.p) / 8);
      opts.push({
        k: 'pass',
        kind: 'through',
        t,
        v: v + P.runner,
        x: s.x + dir(m.ti) * lead,
        y: s.y + s.vy * 0.4,
        style: 'flick'
      });
    } else if (c.d < 8)
      opts.push({ k: 'pass', kind: 'pass', t, v, x: s.x + s.vx * 0.3, y: s.y + s.vy * 0.3, style: 'down' });
    else
      opts.push({
        k: 'pass',
        kind: 'pass',
        t,
        v: v - 0.05,
        x: s.x + s.vx * 0.3,
        y: s.y + s.vy * 0.3,
        style: 'pass'
      });
  }
  /* nobody to find: just head it forward, away from trouble */
  opts.push({
    k: 'pass',
    kind: 'long',
    t: null,
    v: 0.05,
    x: clamp(m.x + dir(m.ti) * rnd(8, 14), 2, PW - 2),
    y: clamp(m.y + rnd(-5, 5), 2, PH - 2),
    style: 'flick'
  });
  const o = sideChoose(m, opts, press);
  headBall(m, o.x, o.y, o.t, o.style);
  emit('decide', { m, ch: { k: 'pass', kind: 'head' } });
  if (chat() && R() < 0.45)
    say(
      pick(
        !o.t
          ? [`${m.p.name} heads it on.`, `${m.p.name} gets his head to it.`]
          : o.style === 'flick'
            ? [`${m.p.name} flicks it on for ${o.t.p.name}!`, `Flicked on by ${m.p.name}.`]
            : o.style === 'down'
              ? [
                  `${m.p.name} knocks it down for ${o.t.p.name}.`,
                  `${m.p.name} cushions a header to ${o.t.p.name}.`
                ]
              : [
                  `${m.p.name} heads it to ${o.t.p.name}.`,
                  `Good header from ${m.p.name}, straight to ${o.t.p.name}.`
                ]
      )
    );
  return true;
}
/* a defender meeting a cross with time to spare: heads it to a team-mate rather than away */
function headToMate(m, press) {
  const b = M.ball;
  if (b.h < 0.9 || press < 2.5) return false;
  if (R() > PREF.head.defMate * m.p.ps.cmp * m.p.aw) return false;
  const hm = [];
  for (const c of headTargets(m, 6, 18)) {
    if (c.fwd < -2 || fx(c.t.x, m.ti) < 12) continue;
    const v = c.fr + c.fwd / 40;
    if (v > 0.2) hm.push({ k: 'pass', kind: 'pass', t: c.t, v });
  }
  if (!hm.length) return false;
  const best = sideChoose(m, hm, press).t;
  emit('decide', { m, ch: { k: 'pass', kind: 'head' } });
  headBall(m, ...aimAt(m, best, 0.3), best, 'pass');
  if (chat() || R() < 0.3)
    say(
      pick([
        `${m.p.name} heads it down to ${best.p.name}.`,
        `Calm header from ${m.p.name} to ${best.p.name}.`
      ])
    );
  return true;
}
