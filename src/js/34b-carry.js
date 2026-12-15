/* ---------- carrying the ball: a run with a purpose, not a step at a time.
   A carry can bend round defenders and can cut across a marker to open a shot or a pass. ---------- */
/* how far a ball at (x, y) can travel at angle a before it crosses a line */
function toEdge(x, y, a) {
  const ca = Math.cos(a),
    sa = Math.sin(a);
  let d = 99;
  if (ca > 1e-3) d = Math.min(d, (PW - x) / ca);
  if (ca < -1e-3) d = Math.min(d, -x / ca);
  if (sa > 1e-3) d = Math.min(d, (PH - y) / sa);
  if (sa < -1e-3) d = Math.min(d, -y / sa);
  return Math.max(0, d);
}
/* how far can he run this way before an opponent gets there first, or the line? */
function freeRun(m, a) {
  const b = M.ball,
    sp = runSpd(m.p) * 0.82,
    ca = Math.cos(a),
    sa = Math.sin(a);
  let free = Math.min(3, Math.max(0, toEdge(b.x, b.y, a) - 1));
  for (const L of [4, 7, 10, 14, 18]) {
    const px = b.x + ca * L,
      py = b.y + sa * L;
    if (px < 1 || px > PW - 1 || py < 1.5 || py > PH - 1.5) break;
    const tc = L / sp;
    let ok = true;
    for (const o of M.ms) {
      if (o.ti === m.ti || o.stun > 0) continue;
      const to = 0.25 + Math.max(0, hyp(o.x - px, o.y - py) - 1.3) / (runSpd(o.p) * 0.95);
      if (to < tc) {
        ok = false;
        break;
      }
    }
    if (!ok) break;
    free = L;
  }
  return free;
}
/* from this spot, how good a look at goal would he get? (0 = none) */
function shotLook(x, y, ti, p) {
  const gx = oppGX(ti),
    D = hyp(gx - x, PH / 2 - y);
  if (D > 26) return 0;
  let lane = 9;
  for (const o of M.ms) if (o.ti !== ti && !o.gk) lane = Math.min(lane, segDist(o.x, o.y, x, y, gx, PH / 2));
  const ang = Math.abs(PH / 2 - y) / Math.max(D, 1);
  return (
    Math.min(0.8, 0.95 * Math.exp(-D / 12)) *
    (0.55 + p.sho / 200) *
    (1 - Math.min(0.7, ang * 0.6)) *
    clamp(lane / 2.5, 0.2, 1)
  );
}
/* the carry options: forward and diagonal, away from pressure, and across the marker */
function carryOptions(m, opts, here, noise, opp, f, st, cnt, ment) {
  const b = M.ball,
    ti = m.ti,
    dr = dir(ti),
    gx = oppGX(ti),
    ga = Math.atan2(PH / 2 - b.y, gx - b.x),
    away = opp ? Math.atan2(b.y - opp.y, b.x - opp.x) : ga,
    sk = (0.65 * m.p.drb + 0.35 * m.p.pac) / 100,
    D0 = hyp(gx - b.x, PH / 2 - b.y);
  const dirs = [ga, ga + 0.6, ga - 0.6, ga + 1.2, ga - 1.2, dr > 0 ? 0 : Math.PI, away].map(a => [a, false]);
  /* across the marker: sideways along the edge of the box or the flank, to open a shot or a lane */
  if (opp && d2(opp, m) < 8 && fx(b.x, ti) > PW * 0.55)
    for (const s of [-1, 1]) dirs.push([(dr > 0 ? 0 : Math.PI) + s * 1.45, true]);
  const look0 = shotLook(b.x, b.y, ti, m.p);
  for (const [a, across] of dirs) {
    const Lf = Math.min(freeRun(m, a), across ? 7 : 16),
      L = Math.max(4, Lf),
      px = clamp(b.x + Math.cos(a) * L, 1, PW - 1),
      py = clamp(b.y + Math.sin(a) * L, 2, PH - 2),
      tc = 4 / (runSpd(m.p) * 0.78);
    /* the risk is in the first few metres: can someone get to him straight away? */
    let mg = 9;
    for (const o of M.ms)
      if (o.ti !== ti)
        for (const q of [0.5, 1]) {
          const qx = b.x + Math.cos(a) * 4 * q,
            qy = b.y + Math.sin(a) * 4 * q,
            to = 0.2 + Math.max(0, hyp(o.x - qx, o.y - qy) - 1.2) / (runSpd(o.p) * 0.95);
          mg = Math.min(mg, to - tc * q);
        }
    const succ = clamp(
      0.45 +
        mg * 0.7 +
        (sk - 0.5) * 0.5 +
        (1 - m.p.aw) * 0.1 +
        (has(m.p, 'show') ? 0.1 : 0) +
        (Lf >= 7 ? 0.1 : 0),
      0.06,
      0.95
    );
    const wide = Math.abs(b.y - PH / 2) > 14 && fx(b.x, ti) > PW * 0.45,
      inward = Math.abs(py - PH / 2) < Math.abs(b.y - PH / 2) - 2;
    /* an inverted winger (strong foot on the inside) likes to come in; a classic one goes down the line */
    const inv = wide && m.sl[2] !== 'DF' && footIn(m.p, b.y, ti);
    const wf = !wide
      ? 1
      : inward
        ? (has(m.p, 'inside')
            ? PREF.carry.wideInside
            : has(m.p, 'crosser')
              ? PREF.carry.wideInsideCrosser
              : 1) *
          (m.sl[2] === 'DF'
            ? 1
            : inv
              ? PREF.carry.invertIn + (PREF.carry.invertInSho * m.p.sho) / 100
              : PREF.carry.classicIn)
        : (has(m.p, 'crosser') ? PREF.carry.lineCrosser : 1) *
          (st === 'wing' ? 1 + PREF.carry.lineStyle * f : 1) *
          (m.sl[2] === 'DF' ? 1 : inv ? PREF.carry.lineInvert : PREF.carry.lineClassic);
    let gain = val(px, py, ti) - (wide ? wingV(px, py, ti) : 0);
    /* cutting across: worth it for the look at goal it opens, not the ground it gains */
    if (across) {
      const lk = shotLook(px, py, ti, m.p);
      gain = Math.max(
        gain,
        val(b.x, b.y, ti) +
          Math.max(0, lk - look0) * (PREF.carry.acrossLook + PREF.carry.acrossEgo * m.p.ps.ego)
      );
    }
    let v =
      wf *
      (succ * gain - (1 - succ) * here) *
      (PREF.carry.egoBase + PREF.carry.egoAdd * m.p.ps.ego) *
      (has(m.p, 'show') ? PREF.carry.show : 1) *
      (st === 'short' ? 1 - PREF.carry.short * f : 1) *
      (cnt && Math.cos(a) * dr > 0.5 ? PREF.carry.counter : 1) *
      (1 + ment * PREF.carry.ment) *
      noise();
    /* committed: he keeps going the way he set off unless something clearly better turns up */
    const c = m.carry;
    if (c && c.t > M.t) {
      let da = Math.abs(a - c.a) % (2 * Math.PI);
      if (da > Math.PI) da = 2 * Math.PI - da;
      if (da < 0.6) v += PREF.carry.keepGoing;
    }
    const isCut = (wide && inward) || across;
    /* he's already come inside: one cut opens the shot, a second and third are worth much less */
    if (isCut && v > 0 && cutting(m)) v *= Math.pow(PREF.drib.recut, m.cutN || 1);
    opts.push({ k: 'drib', cut: isCut, across, a, Lf, v, px, py });
  }
  return D0;
}
/* has he just cut inside? The moment lasts while the move is on */
const cutting = m => m.cutT != null && M.t < (m.cutEnd || m.cutT + 3);
/* how much room he has to shoot: 1 with nobody within a few metres between him and goal, 0 with a man on him */
function shotRoom(m) {
  const gx = oppGX(m.ti),
    D = hyp(gx - m.x, PH / 2 - m.y) || 1,
    ux = (gx - m.x) / D,
    uy = (PH / 2 - m.y) / D;
  let r = 1;
  for (const o of M.ms) {
    if (o.ti === m.ti || o.gk) continue;
    const dx = o.x - m.x,
      dy = o.y - m.y,
      along = dx * ux + dy * uy,
      side = Math.abs(-dx * uy + dy * ux),
      d = hyp(dx, dy);
    if (d < 1.6) r = Math.min(r, 0.15);
    else if (along > 0 && side < 2.5 + along * 0.15 && d < 6)
      r = Math.min(r, clamp((d - 1.6) / 4.4, 0.15, 1));
  }
  return r;
}
/* he sets off: commit to the run */
function startCarry(m, ch) {
  m.carry = { a: ch.a, t: M.t + Math.max(0.8, ch.Lf / (runSpd(m.p) * 0.8)), across: ch.across };
  m.cx = ch.px;
  m.cy = ch.py;
  m.cd = ch.across ? rnd(0.3, 0.45) : rnd(0.45, 0.7);
}
/* steering while carrying: bend round a defender who steps across, keep heading for the space */
function steerCarry(own, tx, ty) {
  if (!own.carry || own.carry.t <= M.t) return [tx, ty];
  const hx = tx - own.x,
    hy = ty - own.y,
    hl = hyp(hx, hy) || 1,
    ux = hx / hl,
    uy = hy / hl;
  /* run out of grass: the carry is over, he has to choose again */
  if (toEdge(own.x, own.y, Math.atan2(uy, ux)) < 1.5) {
    own.carry.t = M.t;
    return [clamp(tx, 1.2, PW - 1.2), clamp(ty, 1.2, PH - 1.2)];
  }
  let sx = 0;
  for (const o of M.ms) {
    if (o.ti === own.ti) continue;
    const dx = o.x - own.x,
      dy = o.y - own.y,
      along = dx * ux + dy * uy,
      side = -dx * uy + dy * ux,
      d = hyp(dx, dy);
    if (along > 0 && along < 7 && Math.abs(side) < 3.5 && d < 7) sx += (side >= 0 ? -1 : 1) * (7 - d) * 0.6;
  }
  sx = clamp(sx, -4, 4);
  return [clamp(own.x + ux * 6 - uy * sx, 1.2, PW - 1.2), clamp(own.y + uy * 6 + ux * sx, 1.2, PH - 1.2)];
}
/* first touch with intent: with grass in front of him he pushes it forward and is already going */
function touchForward(m) {
  const b = M.ball,
    dr = dir(m.ti);
  if (m.gk || m.head || fx(m.x, m.ti) < 15) return false;
  for (const o of M.ms) if (o.ti !== m.ti && (o.x - m.x) * dr > -1 && d2(o, m) < 7) return false;
  if (R() > 0.35 + 0.35 * m.p.aw + 0.2 * m.p.ps.cnf) return false;
  const a = Math.atan2((PH / 2 - m.y) * 0.25, dr);
  b.vx = Math.cos(a) * rnd(2.5, 3.8);
  b.vy = Math.sin(a) * rnd(2.5, 3.8);
  m.cx = clamp(m.x + Math.cos(a) * 8, 1, PW - 1);
  m.cy = clamp(m.y + Math.sin(a) * 8, 2, PH - 2);
  m.carry = { a, t: M.t + 1.2, across: false };
  m.cd = Math.min(m.cd, rnd(0.35, 0.55));
  return true;
}
/* ---------- passing with vision: a pass is also worth what the receiver can do next ---------- */
/* the best next ball from (tx,ty): a team-mate running into space, or the passer himself going for the return */
function passVision(m, t, tx, ty) {
  const ti = m.ti,
    dr = dir(ti),
    base = val(tx, ty, ti);
  let best = 0,
    who = null;
  for (const t2 of M.ms) {
    if (t2.ti !== ti || t2 === t || t2.gk || t2.stun > 0) continue;
    let fx2, fy2;
    if (t2 === m) {
      /* give and go: only a player who will actually make the run */
      if (m.p.ps.wr < 0.45 || fx(m.x, ti) < 40) continue;
      fx2 = m.x + dr * 9;
      fy2 = m.y + (ty - m.y) * -0.3;
    } else {
      /* the third man: only one he has in his picture, where he pictures him going */
      if (!knows(m, t2)) continue;
      const s2 = seenAs(m, t2);
      if (s2.run > 0) {
        fx2 = s2.rx;
        fy2 = s2.ry;
      } else {
        fx2 = s2.x + s2.vx * 0.8;
        fy2 = s2.y + s2.vy * 0.8;
      }
    }
    if ((fx2 - tx) * dr < 5 || offsidePos({ x: fx2 }, ti, tx)) continue;
    let lane = 9;
    for (const o of M.ms) if (o.ti !== ti) lane = Math.min(lane, segDist(o.x, o.y, tx, ty, fx2, fy2));
    if (lane < 2.2 || openAt(fx2, fy2, ti) < 4) continue;
    const g = val(fx2, fy2, ti) * 0.8 * clamp(lane / 4, 0.5, 1) - base;
    if (g > best) {
      best = g;
      who = t2;
    }
  }
  /* he only sees it if he's aware and a passer; the rest just play the ball to feet */
  const vis = (0.2 + 0.6 * m.p.aw) * (0.5 + (0.5 * m.p.pas) / 100) * (has(m.p, 'play') ? 1.3 : 1);
  return [best * vis, who];
}
