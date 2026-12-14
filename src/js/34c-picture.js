/* ---------- the picture in his head: which team-mates a player has noticed, and where they were going ----------
   Players don't see the whole pitch at every touch. They look up now and then, aware players more often,
   and check over their shoulder when the ball is on its way to them. What they saw stays in their head for a
   few seconds. A team-mate who was running is remembered as still running along his run; one who was
   standing is remembered where he stood. So the picture goes stale: a runner who changed direction since
   gets a ball played to where the passer thought he would be. */
const PIC = {
  near: 9, // within this many metres he always knows where a team-mate is
  keep: 1.5, // seconds a sighting stays in his head ...
  keepAw: 1.5, // ... plus this times awareness
  every: 1.3, // seconds between looks off the ball ...
  everyAw: 0.7, // ... minus this times awareness
  shoulder: 0.25, // chance of a shoulder check as the ball comes to him ...
  shoulderAw: 0.6, // ... plus this times awareness
  shoulderPlay: 0.2, // ... plus this for a Playmaker
  behind: 0.6, // in a shoulder check, chance to take in each man behind him ...
  behindAw: 0.35, // ... plus this times awareness
  glance: 0.15, // without one, chance to catch a man behind him anyway ...
  glanceAw: 0.6, // ... plus this times awareness
  drift: 1 // seconds a man standing or jogging is assumed to keep moving the way he was
};
function lookUp(m, shoulder) {
  const b = M.ball,
    own = b.owner === m,
    /* on the ball he faces the way he's going (or the goal); off it, he watches the ball */
    hd = own
      ? hyp(m.vx, m.vy) > 1.2
        ? Math.atan2(m.vy, m.vx)
        : dir(m.ti) > 0
          ? 0
          : Math.PI
      : Math.atan2(b.y - m.y, b.x - m.x),
    aw = m.p.aw;
  m.pic = m.pic || new Map();
  for (const t of M.ms) {
    if (t.ti !== m.ti || t === m) continue;
    const dx = t.x - m.x,
      dy = t.y - m.y,
      d = hyp(dx, dy);
    let da = Math.abs(Math.atan2(dy, dx) - hd);
    if (da > Math.PI) da = 2 * Math.PI - da;
    const ok =
      d < PIC.near ||
      (da < 1.6
        ? R() < 0.97 - (d > 35 ? 0.35 * (1 - aw) : 0)
        : R() < (shoulder ? PIC.behind + PIC.behindAw * aw : PIC.glance + PIC.glanceAw * aw));
    if (ok) m.pic.set(t, { x: t.x, y: t.y, vx: t.vx, vy: t.vy, run: t.run, rx: t.rx, ry: t.ry, t: M.t });
  }
}
/* every player looks up now and then, and checks his shoulder when a pass is coming to him */
function scanTick() {
  const b = M.ball;
  for (const m of M.ms) {
    if (m.gk || m.stun > 0) continue;
    if (b.recv === m && M.pass && m.scanK !== M.pass.t) {
      m.scanK = M.pass.t;
      if (R() < PIC.shoulder + PIC.shoulderAw * m.p.aw + (has(m.p, 'play') ? PIC.shoulderPlay : 0)) {
        lookUp(m, true);
        m.scanT = M.t + (PIC.every - PIC.everyAw * m.p.aw) * rnd(0.8, 1.2);
        continue;
      }
    }
    if (M.t >= (m.scanT || 0)) {
      lookUp(m, false);
      m.scanT = M.t + (PIC.every - PIC.everyAw * m.p.aw) * rnd(0.8, 1.2);
    }
  }
}
/* does he have this team-mate in his picture right now? */
function knows(m, t) {
  if (hyp(t.x - m.x, t.y - m.y) < PIC.near) return true;
  const r = m.pic && m.pic.get(t);
  return !!r && M.t - r.t < PIC.keep + PIC.keepAw * m.p.aw;
}
/* the team-mate as he pictures him: where he was, carried on along his run or the way he was moving.
   Close by, or not in his picture at all, it's simply the real man. */
function seenAs(m, t) {
  if (hyp(t.x - m.x, t.y - m.y) < PIC.near || !knows(m, t)) return t;
  const r = m.pic.get(t),
    a = M.t - r.t;
  let x, y, vx, vy, run;
  if (r.run > 0) {
    /* he saw him set off on a run: he pictures him further along it, at the pace he was going */
    const sp = Math.max(hyp(r.vx, r.vy), 3),
      L = hyp(r.rx - r.x, r.ry - r.y),
      k = L > 0.01 ? Math.min(1, (sp * a) / L) : 1;
    x = r.x + (r.rx - r.x) * k;
    y = r.y + (r.ry - r.y) * k;
    vx = k < 1 ? ((r.rx - r.x) / L) * sp : 0;
    vy = k < 1 ? ((r.ry - r.y) / L) * sp : 0;
    run = Math.max(0, r.run - a);
  } else {
    const s = Math.min(a, PIC.drift);
    x = r.x + r.vx * s;
    y = r.y + r.vy * s;
    vx = a < PIC.drift ? r.vx : 0;
    vy = a < PIC.drift ? r.vy : 0;
    run = 0;
  }
  const v = Object.create(t);
  v.x = clamp(x, 1, PW - 1);
  v.y = clamp(y, 1, PH - 1);
  v.vx = vx;
  v.vy = vy;
  v.run = run;
  v.rx = r.rx;
  v.ry = r.ry;
  return v;
}
