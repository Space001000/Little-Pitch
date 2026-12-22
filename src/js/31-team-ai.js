/* each player has their own brain: personal work rate (wr), awareness (aw), aggression (agg) */
/* team shape: a back line that steps up and drops together, a block that is compact without the ball and stretched with it */
function lineStep() {
  const b = M.ball,
    poss = b.owner ? b.owner.ti : b.last ? b.last.ti : -1;
  for (const ti of [0, 1]) {
    const ment = M.teams[ti].tactic.ment - 1,
      dial = M.teams[ti].tactic.line || 0,
      bd = fx(b.x, ti);
    /* with the ball out wide near our goal, the back line drops into the box to defend the cross */
    const wideIn = poss !== ti && bd < 36 && Math.abs(b.y - PH / 2) > 13;
    const tgt =
        poss === ti
          ? clamp(bd - 26, 16, 56) + ment * 4
          : wideIn
            ? clamp(bd - 22, 7, 14)
            : M.teams[ti].tactic.style === 'counter'
              ? clamp(bd - 21, 10, 32 + ment * 10)
              : clamp(bd - 17, 11, 38 + ment * 10),
      sp = (poss === ti ? (bd > M.line[ti] + 30 ? 7 : 4.5) : 6) * DT;
    /* the manager's line: deeper or higher than the team would stand by itself */
    const want =
      dial && !wideIn ? clamp(tgt + dial * (poss === ti ? PREF.plan.lineOn : PREF.plan.lineOff), 8, 58) : tgt;
    M.line[ti] += clamp(want - M.line[ti], -sp, sp);
  }
}
const onside = (m, x) => {
  const lim = lastLine(m.ti) - 0.5 + (1 - m.p.aw) * 3.5,
    px = fx(x, m.ti);
  return px > lim ? (m.ti ? PW - lim : lim) : x;
};
function anchor(m) {
  const T = M.teams[m.ti],
    b = M.ball,
    poss = b.owner ? b.owner.ti : b.last ? b.last.ti : -1,
    r = m.sl[2];
  if (m.gk) {
    const bd = Math.abs(b.x - ownGX(m.ti)),
      gx = ownGX(m.ti) + dir(m.ti) * (1.2 + clamp((40 - bd) / 40, 0, 1) * 2.8);
    return [gx, PH / 2 + clamp((b.y - PH / 2) * 0.32, -3.3, 3.3)];
  }
  const att = poss === m.ti,
    L = M.line[m.ti];
  const ctr = T.tactic.style === 'counter';
  let ax = L + (m.sl[0] - 0.19) * PW * (att ? 0.78 : ctr ? 0.5 : 0.58);
  if (!att && r === 'FW') ax += (1 - m.p.wr) * 12;
  const role = m.sl[3];
  /* a holding mid stays in front of the back line, with or without the ball */
  if (role === 'DM') ax = L + (m.sl[0] - 0.19) * PW * (att ? 0.5 : 0.55);
  /* a number 10 finds the pocket between their midfield and defence, and doesn't track all the way back */
  if (role === 'AM') ax = att ? Math.max(ax, Math.min(lastLine(m.ti) - 7, PW * 0.8)) : ax + 4;
  /* the out-ball waits on the shoulder of the last defender */
  if (!att && ctr && m === outletOf(m.ti)) ax = Math.max(ax, Math.min(lastLine(m.ti) - 1, PW * 0.62));
  if (att && r !== 'DF') ax += (m.p.wr - 0.8) * 4;
  ax = clamp(ax, 4, PW - 4);
  let wx = m.ti ? PW - ax : ax;
  if (att) wx = onside(m, wx);
  let ay = m.sl[1];
  if (att) {
    ay = 0.5 + (ay - 0.5) * (T.tactic.style === 'wing' && r !== 'DF' ? 1.3 + (0.2 * T.fam.wing) / 100 : 1.25);
    ay += (b.y / PH - ay) * 0.06;
    if (m.sl[3] === 'AM') ay += (b.y / PH - ay) * 0.35;
  } else {
    ay = 0.5 + (ay - 0.5) * 0.78;
    ay += (b.y / PH - 0.5) * 0.32;
  }
  /* the holding mid screens the middle */
  if (m.sl[3] === 'DM') ay = 0.5 + (ay - 0.5) * 0.6;
  return [wx + m.ox * 0.5, clamp(clamp(ay, 0.04, 0.96) * PH + m.oy, 1.5, PH - 1.5)];
}
const settle = m => {
  if (onCounter(m.ti)) return rnd(0.05, 0.18) + (1 - m.p.aw) * 0.1;
  const o = nearOpp(m),
    pr = o ? d2(o, m) : 9;
  return (pr > 6 ? rnd(0.5, 0.95) : pr > 3 ? rnd(0.28, 0.5) : rnd(0.12, 0.25)) + (1 - m.p.aw) * 0.15;
};
function offside(m) {
  emit('offside', { m });
  refCall('whistle', m.x, m.y);
  const b = M.ball,
    ti = 1 - m.ti;
  say(pick([`Offside! ${m.p.name} was caught out.`, `Flag's up, ${m.p.name} went too early.`]));
  setRestart('free', ti, clamp(m.x, 1, PW - 1), clamp(m.y, 1, PH - 1), null, rnd(1, 1.6));
  M.offs = (M.offs || 0) + 1;
}
const openAt = (x, y, ti) => {
  let o = 12;
  for (const q of M.ms)
    if (q.ti !== ti) {
      const d = hyp(q.x - x, q.y - y);
      if (d < o) o = d;
    }
  return o;
};
function lastLine(ti) {
  let v = -1;
  for (const q of M.ms)
    if (q.ti !== ti && !q.gk) {
      const p = ti ? PW - q.x : q.x;
      if (p > v) v = p;
    }
  return v;
}
function offBall(m, poss) {
  const T = M.teams[m.ti],
    r = m.sl[2],
    dr = dir(m.ti),
    b = M.ball,
    [ax, ay] = anchor(m);
  m.ox = clamp(m.ox + rnd(-1.5, 1.5), -4, 4);
  m.oy = clamp(m.oy + rnd(-1.5, 1.5), -4, 4);
  if (m.gk) {
    m.tx = ax;
    m.ty = ay;
    m.spd = 0.6;
    return;
  }
  if (poss === m.ti) {
    const bp = m.ti ? 1 - b.x / PW : b.x / PW,
      wide = Math.abs(m.sl[1] - 0.5) > 0.3;
    const runner =
      r === 'FW' ||
      (r === 'MF' && m.sl[3] !== 'DM' && R() < 0.3) ||
      (r === 'DF' &&
        wide &&
        (T.tactic.style === 'wing' || T.tactic.ment === 2 || (insOf(m) && insK(m, 'fb') > 0)) &&
        R() <
          (insOf(m) && insK(m, 'fb') > 0 && T.tactic.style !== 'wing' && T.tactic.ment !== 2 ? 0.15 : 0.4));
    if (
      m.run <= 0 &&
      runner &&
      bp > 0.3 &&
      R() <
        (0.25 + 0.3 * m.p.wr) *
          (r === 'FW' ? 1 : 0.5) *
          (has(m.p, 'speed') ? 1.5 : 1) *
          (insOf(m) ? insMul(m, 'st', PREF.ins.runBehind) : 1)
    ) {
      const ll = lastLine(m.ti),
        px = clamp(ll + rnd(6, 14), 10, PW - 4);
      m.run = rnd(1.8, 3.2);
      emit('run', { m });
      if (insOf(m) && insK(m, 'st') > 0) insSay(m, 'st');
      m.rx = m.ti ? PW - px : px;
      m.ry = clamp(ay * 0.6 + m.y * 0.4 + rnd(-7, 7), 3, PH - 3);
    }
    /* attacking the box: near post, far post, and a late arrival at the edge */
    const bfx = fx(b.x, m.ti),
      wideB = Math.abs(b.y - PH / 2) > 13,
      own = b.owner;
    const threat =
      own && own !== m && own.ti === m.ti && (wideB ? bfx > 52 : bfx > 76) && r !== 'DF' && m.sl[3] !== 'DM';
    if (
      (m.run <= 0 || (r === 'FW' && wideB && bfx > 60)) &&
      !m.box &&
      threat &&
      R() <
        (r === 'FW'
          ? 0.75
          : wideSlot(m) && Math.sign(m.y - PH / 2) !== Math.sign(b.y - PH / 2)
            ? 0.5
            : 0.18) +
          0.35 * m.p.wr
    ) {
      const gx = oppGX(m.ti),
        side = Math.sign(b.y - PH / 2) || 1,
        taken = k => M.ms.some(t => t !== m && t.ti === m.ti && t.run > 0 && t.box === k);
      let k =
        r === 'FW'
          ? taken('near')
            ? taken('far')
              ? 'edge'
              : 'far'
            : 'near'
          : taken('edge')
            ? taken('far')
              ? null
              : 'far'
            : 'edge';
      if (k) {
        m.box = k;
        m.run = rnd(1.6, 2.6);
        m.boxT = M.t;
        if (k === 'near') {
          m.rx = gx - dr * rnd(4, 7);
          m.ry = PH / 2 + side * rnd(2, 6);
        } else if (k === 'far') {
          m.rx = gx - dr * rnd(5, 9);
          m.ry = PH / 2 - side * rnd(2, 7);
        } else {
          m.rx = gx - dr * rnd(14, 19);
          m.ry = PH / 2 + rnd(-7, 7);
        }
        m.bx = m.rx;
        m.by = m.ry;
      }
    }
    /* once he has a spot in the box, he stays on it while the ball is out wide: he hangs just off it,
       onside, and goes again when the cross looks like coming, so he arrives with the ball, not before it */
    if (m.run <= 0 && m.box && threat && M.t - m.boxT < 12) {
      if (R() < 0.12 + 0.12 * m.p.ps.wr + (fx(b.x, m.ti) > PW - 16 ? 0.15 : 0)) {
        m.run = rnd(1, 1.8);
        m.rx = m.bx + rnd(-1.5, 1.5);
        m.ry = m.by + rnd(-1.5, 1.5);
      } else {
        m.tx = onside(m, m.bx - dr * rnd(3, 5));
        m.ty = m.by + rnd(-1, 1);
        m.spd = 0.55;
        return;
      }
    }
    if (m.run > 0) {
      const free = b.recv === m;
      m.tx = free ? m.rx : onside(m, m.rx);
      m.ty = m.ry;
      m.spd = 1;
      return;
    }
    m.box = null;
    /* support: the two nearest team-mates come short at an angle to give the carrier an option */
    if (m.sup && own && own !== m) {
      let best = null,
        bs = -99;
      const gx = oppGX(m.ti),
        toG = Math.atan2(PH / 2 - own.y, gx - own.x);
      for (const a of [toG + 0.8, toG - 0.8, toG + 1.6, toG - 1.6, toG + 2.4, toG - 2.4]) {
        const rr = rnd(7, 12),
          x = onside(m, clamp(own.x + Math.cos(a) * rr, 2, PW - 2)),
          y = clamp(own.y + Math.sin(a) * rr, 2, PH - 2);
        const lane = Math.min(
          6,
          ...M.ms.filter(q => q.ti !== m.ti).map(q => segDist(q.x, q.y, own.x, own.y, x, y))
        );
        const s =
          Math.min(openAt(x, y, m.ti), 7) * 0.5 +
          lane * 0.5 +
          (x - own.x) * dr * 0.04 -
          hyp(x - m.x, y - m.y) * 0.06 +
          R() * 0.8;
        if (s > bs) {
          bs = s;
          best = [x, y];
        }
      }
      m.tx = best[0];
      m.ty = best[1];
      const d = hyp(m.tx - m.x, m.ty - m.y);
      m.spd = d > 6 ? 0.95 : 0.65;
      m.rt = Math.min(m.rt, 0.35 + (1 - m.p.aw) * 0.4);
      return;
    }
    findSpace(m, ax, ay);
    return;
  }
  if (poss === 1 - m.ti) {
    if (r === 'FW' && m.p.wr < 0.75) {
      m.tx = ax;
      m.ty = ay;
      m.spd = 0.4;
      return;
    }
    if (
      m.mark &&
      (hyp(m.mark.x - ax, m.mark.y - ay) > 15 ||
        M.ms.some(t => t !== m && t.ti === m.ti && t.mark === m.mark && d2(t, m.mark) < d2(m, m.mark)))
    )
      m.mark = null;
    if (!m.mark) {
      let bd = 12;
      for (const q of M.ms)
        if (q.ti !== m.ti && !q.gk && q !== b.owner && !M.ms.some(t => t.ti === m.ti && t.mark === q)) {
          const d = hyp(q.x - ax, q.y - ay);
          if (d < bd) {
            bd = d;
            m.mark = q;
          }
        }
    }
    const gx = ownGX(m.ti),
      gy = PH / 2,
      beaten = (m.x - b.x) * dr > 2 && Math.abs(b.x - gx) < 50;
    if (m.mark) {
      const q = m.mark,
        d = hyp(gx - q.x, gy - q.y) || 1,
        dBall = hyp(q.x - b.x, q.y - b.y);
      /* tight near the ball and near our goal; further away he drops off his man and covers the space inside.
         The ball being played to his man brings him back in close */
      const near = b.recv === q ? 0 : clamp((dBall - 9) * 0.28, 0, 6) + clamp((d - 24) * 0.08, 0, 3),
        cbK = insOf(m) ? insK(m, 'cb') : 0,
        tight =
          (1.8 + near + (1 - m.p.aw) * 1.5 + (has(m.p, 'watch') ? 2.5 : 0)) * (1 - PREF.ins.stepTight * cbK) +
          PREF.legs.mark * tiredOf(m),
        zone = b.recv === q ? 0.1 : clamp((dBall - 12) / 30, 0.2, 0.55);
      const mx = q.x + ((gx - q.x) / d) * tight + (b.x - q.x) * 0.12,
        my = q.y + ((gy - q.y) / d) * tight + (b.y - q.y) * 0.18;
      m.tx = mx * (1 - zone) + ax * zone;
      m.ty = my * (1 - zone) + ay * zone;
      if (r === 'DF' && !beaten) {
        const lo = M.line[m.ti] - 1 - (1 - m.p.aw) * 4;
        if (fx(m.tx, m.ti) < lo) m.tx = m.ti ? PW - lo : lo;
        /* told to hold the line: he doesn't follow his man far into midfield */
        if (cbK < 0) {
          const hi = M.line[m.ti] + PREF.ins.holdGap * (1 + cbK) + 2;
          if (fx(m.tx, m.ti) > hi) m.tx = m.ti ? PW - hi : hi;
        }
      }
      m.spd = beaten || (q.x - m.x) * dr < -2 ? 1 : 0.7;
      return;
    }
    if (Math.abs(b.x - gx) < 40) {
      const t = clamp(0.35 + (1 - m.p.aw) * 0.2, 0.3, 0.6),
        lx = b.x + (gx - b.x) * t,
        ly = b.y + (gy - b.y) * t;
      m.tx = lx * 0.6 + ax * 0.4;
      m.ty = ly * 0.6 + ay * 0.4;
      m.spd = beaten ? 1 : 0.75;
      return;
    }
    m.tx = ax;
    m.ty = ay;
    const d = hyp(ax - m.x, ay - m.y);
    m.spd = beaten || d > 9 ? 0.95 : 0.6;
    return;
  }
  m.tx = ax;
  m.ty = ay;
  m.spd = 0.6;
}
/* off the ball, with the ball ours: find a spot where he is free and the ball can reach him.
   Aware players look at more spots, further away, and anticipate where the ball is going next;
   team-mates already there or heading there make a spot less appealing, so runs spread out */
function findSpace(m, ax, ay) {
  const b = M.ball,
    p = m.p,
    ti = m.ti,
    r = m.sl[2],
    own = b.owner && b.owner.ti === ti ? b.owner : null,
    recv = !own && b.recv && b.recv.ti === ti ? b.recv : null,
    /* where the next pass comes from: the carrier, or (if he reads it) the team-mate the ball is going to */
    ref = own || (recv && R() < p.aw ? recv : b),
    L = lastLine(ti),
    mids = M.ms.filter(o => o.ti !== ti && o.sl[2] === 'MF'),
    mfl = mids.length ? mids.reduce((a, o) => a + fx(o.x, ti), 0) / mids.length : L - 15,
    cand = [];
  const n = 3 + Math.round(6 * p.aw),
    rad = 6 + 10 * p.aw;
  cand.push([ax, ay]);
  for (let i = 0; i < n; i++) {
    const a = R() * 6.3,
      rr = rnd(2, rad);
    cand.push([ax + Math.cos(a) * rr, ay + Math.sin(a) * rr]);
  }
  const at = f => (ti ? PW - f : f);
  /* a pocket between their midfield and defence */
  if (r === 'MF' && L - mfl > 8 && R() < 0.3 + 0.6 * p.aw)
    cand.push([at((mfl + L) / 2 + rnd(-2, 2)), ay + rnd(-7, 7)]);
  /* on the shoulder of the last defender */
  if (
    r === 'FW' &&
    R() < (has(p, 'poacher') ? 0.9 : 0.35) * (insOf(m) ? insMul(m, 'st', PREF.ins.runBehind) : 1)
  )
    cand.push([at(L - rnd(0.5, 2)), PH / 2 + (ay - PH / 2) * 0.5 + rnd(-5, 5)]);
  /* dropping deep to get on the ball */
  if (
    (has(p, 'play') || (r === 'FW' && p.ps.ego < 0.4) || (insOf(m) && insK(m, 'st') < 0)) &&
    R() < 0.5 * (insOf(m) ? insMul(m, 'st', -PREF.ins.dropDeep) : 1)
  )
    cand.push([at(fx(ref.x, ti) + rnd(4, 10)), ref.y + rnd(-9, 9)]);
  const opps = M.ms.filter(o => o.ti !== ti),
    mates = M.ms.filter(t => t.ti === ti && t !== m && !t.gk),
    noiseW = 0.5 + 1.5 * (1 - p.aw),
    keep = 0.05 + 0.08 * (1 - p.ps.wr);
  let best = null,
    bs = -99;
  for (let [x, y] of cand) {
    x = onside(m, clamp(x, 2, PW - 2));
    y = clamp(y, 2, PH - 2);
    const D = hyp(x - ref.x, y - ref.y),
      lane = Math.min(8, ...opps.map(q => segDist(q.x, q.y, ref.x, ref.y, x, y))),
      prog = clamp(fx(x, ti) - fx(ref.x, ti), -10, 22);
    let crowd = 0;
    for (const t of mates) {
      const d = Math.min(hyp(t.x - x, t.y - y), hyp(t.tx - x, t.ty - y));
      if (d < 7) crowd += (7 - d) * 0.3;
    }
    const sc =
      Math.min(openAt(x, y, ti), 9) * 0.5 +
      lane * 0.35 +
      prog * (r === 'DF' ? 0.02 : 0.05 + 0.03 * p.ps.wr) -
      (D < 6 ? (6 - D) * 0.4 : D > 32 ? (D - 32) * 0.15 : 0) -
      hyp(x - ax, y - ay) * keep -
      crowd +
      R() * noiseW;
    if (sc > bs) {
      bs = sc;
      best = [x, y];
    }
  }
  /* the ball-watcher drifts toward the ball */
  if (has(p, 'watch')) {
    best[0] += (b.x - best[0]) * 0.25;
    best[1] += (b.y - best[1]) * 0.25;
  }
  m.tx = best[0];
  m.ty = best[1];
  const d = hyp(m.tx - m.x, m.ty - m.y);
  m.spd = (d > 10 ? 0.9 : d > 4 ? 0.7 : 0.45) * (0.85 + 0.25 * p.ps.wr);
}
/* when does a team go and win the ball: in its pressing zone (set by mentality), or on a trigger */
function pressNow(ti, own) {
  const T = M.teams[ti],
    up = fx(own.x, own.ti),
    ctr = T.tactic.style === 'counter',
    dial = T.tactic.press || 0,
    zone = (ctr ? [60, 52, 44] : [50, 28, 8])[T.tactic.ment] - dial * PREF.plan.pressZone;
  M.press = M.press || [0, 0];
  if (up > zone || up > 78) return true;
  /* a Counter side lets them have it up the pitch and waits */
  if (ctr && up < 28) return false;
  if (M.press[ti] > M.t) return true;
  const back = own.vx * dir(own.ti) < -1.2,
    wide = Math.abs(own.y - PH / 2) > 27,
    fresh = M.t - (own.rcvT ?? -9) < 0.6 && own.cd > 0.1,
    near = M.ms.filter(m => m.ti === ti && !m.gk && d2(m, own) < 9).length;
  if (dial >= 0 && (back || wide || fresh) && near >= 2) {
    M.press[ti] = M.t + 2.5;
    return true;
  }
  /* hot-heads and hard workers sometimes go anyway */
  const n = M.ms.filter(m => m.ti === ti && !m.gk).sort((a, c) => d2(a, own) - d2(c, own))[0];
  return !!n && d2(n, own) < 6 && R() < 0.02 * (n.p.agg + n.p.ps.wr);
}
function think() {
  lineStep();
  const b = M.ball,
    own = b.owner,
    poss = own ? own.ti : b.last ? b.last.ti : -1;
  for (const m of M.ms) m.sup = false;
  if (own && !M.rs && !M.hands) {
    const sp = M.ms
      .filter(m => m.ti === own.ti && m !== own && !m.gk && m.run <= 0 && d2(m, own) < 26)
      .sort((a, c) => d2(a, own) - d2(c, own));
    for (const m of sp.slice(0, fx(own.x, own.ti) > 35 ? 2 : 1)) m.sup = true;
  }
  for (const ti of [0, 1]) {
    const team = M.ms.filter(m => m.ti === ti),
      ch = new Set(),
      free = team.filter(m => m.stun <= 0);
    for (const m of team) m.eng = m.cont = false;
    if (own && own.ti !== ti && M.hands !== own) {
      const gxo = ownGX(ti),
        gs = m => Math.abs(m.x - gxo) < Math.abs(own.x - gxo) - 0.5,
        /* a man-marker isn't drawn away by somebody else's run, unless it comes right past him */
        srt = free
          .filter(m => !m.gk && !(m.man && m.man !== own && d2(m, own) > 4))
          .sort((a, c) => d2(a, own) - d2(c, own));
      /* press as a team only in our pressing zone or on a trigger; otherwise the nearest man holds him up */
      let eng = null;
      if (pressNow(ti, own)) {
        if (srt[0]) ch.add(srt[0]);
        eng = srt.find(m => gs(m) && d2(m, own) < 22);
        if (eng) {
          ch.add(eng);
          eng.eng = true;
        }
        const s2 = srt.find(m => !ch.has(m)),
          high = fx(own.x, ti) > PW * 0.62;
        if (
          s2 &&
          d2(s2, own) <
            ((M.teams[ti].tactic.ment === 2 ? 16 : 9) +
              (high ? 6 : 0) +
              (M.teams[ti].tactic.press || 0) * PREF.plan.pressMan) *
              s2.p.agg +
              2
        )
          ch.add(s2);
      } else if (srt[0]) {
        ch.add(srt[0]);
        srt[0].cont = true;
      }
      for (const m of free) if ((m.man === own || m.dbl === own) && d2(m, own) < 14) ch.add(m);
      const gk = M.gks[ti];
      if (gk && gk.stun <= 0 && (d2(gk, own) < 7 || (!eng && Math.abs(own.x - gxo) < 20))) ch.add(gk);
    } else if (!own && !b.shot && !M.rs && !M.dead) {
      const px = b.x + b.vx * 0.45,
        py = b.y + b.vy * 0.45;
      const pq = m =>
        hyp(m.x - px, m.y - py) * (has(m.p, 'poacher') && Math.abs(px - oppGX(m.ti)) < 18 ? 0.55 : 1);
      const srt = free
        .filter(m => !thrownBy(m) && (!m.gk || hyp(m.x - px, m.y - py) < 14))
        .sort((a, c) => pq(a) - pq(c));
      if (srt[0]) ch.add(srt[0]);
      if (b.recv && b.recv.ti === ti && b.recv.stun <= 0) ch.add(b.recv);
    }
    /* second ball: while a long ball is in the air, the nearest free man drops in a few metres short of where it lands */
    let second = null,
      sx = 0,
      sy = 0;
    if (!own && b.land && !b.shot && !M.rs && !M.dead && b.h > 0.4) {
      const lx = b.land.x,
        ly = b.land.y,
        back = b.land.ti === ti ? -dir(ti) : dir(ti);
      sx = clamp(lx + back * 5, 2, PW - 2);
      sy = ly;
      let bd = 24;
      for (const m of team)
        if (!m.gk && !ch.has(m) && m.stun <= 0 && m.sl[2] !== 'DF') {
          const d = hyp(m.x - sx, m.y - sy);
          if (d < bd) {
            bd = d;
            second = m;
          }
        }
    }
    const box =
      !own && b.land && b.land.cross && !b.shot && !M.rs && !M.dead && b.h > 0.3
        ? boxRuns(ti, team, ch, second)
        : null;
    for (const m of team) {
      if (m === own) continue;
      if (box && box.has(m)) {
        [m.tx, m.ty] = box.get(m);
        m.spd = 1;
        m.rt = Math.min(m.rt, 0.2);
        continue;
      }
      if (m === second) {
        m.tx = sx;
        m.ty = sy;
        m.spd = 1;
        continue;
      }
      if (m.stun > 0) {
        m.tx = m.x;
        m.ty = m.y;
        m.spd = 0;
        continue;
      }
      if (m.gk && b.shot && b.shot.k === m) {
        m.tx = b.shot.kx ?? m.x;
        m.ty = b.shot.ky;
        m.spd = 2;
        m.rt = 0;
        continue;
      }
      if (ch.has(m)) {
        m.rt = Math.min(m.rt, 0.2);
        if (own) {
          const d = d2(m, own);
          if (m.cont) {
            /* hold him up: stay a few metres goal-side, a little inside him, and show him down the line */
            const gxo = ownGX(ti),
              gd = hyp(gxo - own.x, PH / 2 - own.y) || 1,
              hold = 3.8 + 1.8 * (1 - m.p.agg);
            m.tx = own.x + ((gxo - own.x) / gd) * hold;
            m.ty = own.y + ((PH / 2 - own.y) / gd) * hold + Math.sign(PH / 2 - own.y) * 1.2;
            m.spd = d > 8 ? 0.9 * (0.8 + 0.3 * m.p.ps.wr) : 0.6;
            continue;
          }
          if (m.eng || m.gk) {
            const gxo = ownGX(ti),
              gd = hyp(gxo - b.x, PH / 2 - b.y) || 1,
              /* close by, a keeper sets himself between ball and goal and goes down when the touch is loose */
              set = m.gk && d < 6 && d2(own, b) < 0.9,
              hold = set ? 1.5 : m.gk ? 0.5 : m.tcd > 0 ? 1 : 1.8;
            m.tx = b.x + ((gxo - b.x) / gd) * hold;
            m.ty = b.y + ((PH / 2 - b.y) / gd) * hold;
            m.spd = d > 6 ? 1 : 0.8;
          } else {
            const hold = m.tcd > 0 ? 1 : 1.6;
            m.tx = b.x + dir(own.ti) * hold;
            m.ty = b.y + (m.y - b.y) * 0.2;
            m.spd = d > 5 ? 1 : 0.75;
          }
        } else {
          m.tx = b.x + b.vx * 0.45;
          m.ty = b.y + b.vy * 0.45;
          m.spd = 1;
        }
        continue;
      }
      m.rt -= DT;
      if (m.rt > 0) continue;
      m.rt = (0.25 + (1 - m.p.aw) * 0.9 + R() * 0.5) * (1 + PREF.legs.react * tiredOf(m));
      if (m.man || m.dbl) {
        if (m.man) manMark(m, poss);
        else doubleUp(m, poss);
        continue;
      }
      offBall(m, poss);
      wingMove(m, poss);
      counterPace(m);
    }
  }
  if (own) {
    const ti = own.ti,
      gx = oppGX(ti),
      dx = Math.abs(gx - own.x);
    let tx = own.x + dir(ti) * 8,
      ty = own.y + (PH / 2 - own.y) * (dx < 28 ? 0.5 : 0.15);
    if (own.cx != null) {
      tx = own.cx;
      ty = own.cy;
    }
    const carrying = own.carry && own.carry.t > M.t;
    if (carrying) [tx, ty] = steerCarry(own, tx, ty);
    if (M.teams[ti].tactic.style === 'wing' && Math.abs(own.y - PH / 2) > 16 && dx > 18) ty = own.y;
    const opp = M.ms.filter(m => m.ti !== ti).sort((a, c) => d2(a, own) - d2(c, own))[0];
    if (!carrying && opp && d2(opp, own) < 5 && (opp.x - own.x) * dir(ti) > -1)
      ty += (own.y >= opp.y ? 1 : -1) * 3.5;
    if (opp && d2(opp, own) < 2.2 && own.cd > 0.25) own.cd = 0.25;
    if (dx < 3) tx = own.x;
    own.dtx = clamp(tx, 1, PW - 1);
    own.dty = clamp(ty, 2, PH - 2);
    const bd = d2(own, b);
    if (bd > 0.6 && !own.gk) {
      own.tx = b.x + b.vx * 0.25;
      own.ty = b.y + b.vy * 0.25;
      own.spd = 1;
    } else {
      own.tx = own.dtx;
      own.ty = own.dty;
      own.spd = own.gk ? 0.5 : 0.9;
    }
  }
}
function move(m) {
  const own = M.ball.owner === m;
  m.cd -= DT;
  m.tcd -= DT;
  m.run -= DT;
  if (m.slide > 0) m.slide -= DT;
  if (m.stun > 0) {
    m.stun -= DT;
    if (m.stag > 0) m.stag -= DT;
    m.vx *= 0.9;
    m.vy *= 0.9;
    m.x += m.vx * DT;
    m.y += m.vy * DT;
    return;
  }
  let sMax =
    (3.6 + (m.p.pac / 100) * 6) *
    (1 + (m.cf || 0)) *
    (m.inj ? 0.72 : 1) *
    (has(m.p, 'speed') ? 1.07 : 1) *
    legsPace(m) *
    (own ? (sparkOn(m, 'burst') ? 0.97 : 0.64 + (0.24 * m.p.drb) / 100) : 1) *
    (sparkOn(m, 'burst') && !own ? 1.04 : 1) *
    (m.skill && !m.skill.done ? 0.15 : 1);
  if (m.spd === 2) sMax = m.gk ? 9 : 11;
  if (m.diveIn > 0 && (m.diveIn -= DT) <= 0) {
    m.diveIn = 0;
    if (M.ball.shot && M.ball.shot.k === m) m.dive = 0.55;
  }
  if (m.dive > 0) m.dive -= DT;
  else if (m.dive < 0) {
  }
  const dx = m.tx - m.x,
    dy = m.ty - m.y,
    d = hyp(dx, dy),
    want = d < 0.3 ? 0 : Math.min(sMax * Math.min(1, m.spd), d * 2.2);
  let wx = d ? (dx / d) * want : 0,
    wy = d ? (dy / d) * want : 0;
  /* facing a shot: he sees it, then goes, and gets there as the ball does */
  const st = m.gk && M.ball.shot && M.ball.shot.k === m && M.ball.shot.at != null ? M.ball.shot : null;
  if (st) {
    const w = M.t < st.go ? 0 : Math.min(10, d / Math.max(DT, st.at - M.t));
    wx = d ? (dx / d) * w : 0;
    wy = d ? (dy / d) * w : 0;
  }
  if (!own)
    for (const q of M.ms) {
      if (q === m || q.ti !== m.ti) continue;
      const e = hyp(m.x - q.x, m.y - q.y);
      if (e < 2.5 && e > 0) {
        wx += ((m.x - q.x) / e) * (2.5 - e) * 1.2;
        wy += ((m.y - q.y) / e) * (2.5 - e) * 1.2;
      }
    }
  const k = Math.min(1, DT * (m.spd === 2 ? 12 : 2 + 2.5 * m.p.aw + (6 * m.p.pac) / 100));
  m.vx += (wx - m.vx) * k;
  m.vy += (wy - m.vy) * k;
  /* players stay on the pitch, except the one walking out to fetch the ball for a throw-in or corner */
  const out = M.rs && M.rs.taker === m && !M.rs.carry ? 8 : 0;
  /* a keeper stays on his side of the goal line, so he never carries a caught ball into his own net */
  const edge = m.gk && !out ? -GK_LINE : 2 + out;
  m.x = clamp(m.x + m.vx * DT, -edge, PW + edge);
  m.y = clamp(m.y + m.vy * DT, -1 - out, PH + 1 + out);
  const sp = hyp(m.vx, m.vy);
  m.ph += sp * DT * 2.4;
  m.fit = Math.max(5, m.fit - legsUse(m, sp / sMax));
  if (Math.abs(m.vx) > 0.4) m.face = Math.sign(m.vx);
}
/* ball physics: grass friction, air drag, bounces, spin */

/* a cross in the air: attackers go for the near post, the landing spot, the far post and the penalty spot;
   defenders get between them and the goal. Spots are handed out nearest first, so runs spread out */
function boxRuns(ti, team, ch, second) {
  const L = M.ball.land,
    att = L.ti === ti,
    gx = oppGX(L.ti),
    dr = dir(L.ti),
    ny = L.ny,
    out = new Map();
  const pool = team.filter(
    m =>
      !m.gk &&
      !ch.has(m) &&
      m !== second &&
      m.stun <= 0 &&
      Math.abs(m.x - gx) < 26 &&
      Math.abs(m.y - PH / 2) < 24
  );
  const spots = att
    ? [
        [L.x, L.y],
        [gx - dr * 4.5, PH / 2 + ny * 2.5],
        [gx - dr * 6.5, PH / 2 - ny * 3.5],
        [gx - dr * 11, PH / 2],
        [gx - dr * 17, PH / 2 - ny * 4]
      ]
    : [
        [L.x - dr * 1.2, L.y],
        [gx - dr * 3.5, PH / 2 + ny * 2.5],
        [gx - dr * 5.5, PH / 2 - ny * 3],
        [gx - dr * 9, PH / 2],
        [gx - dr * 13, PH / 2 + ny * 3]
      ];
  for (const [x, y] of spots) {
    let best = null,
      bd = 22;
    for (const m of pool) {
      if (out.has(m)) continue;
      const d = hyp(m.x - x, m.y - y) - (att && m.p.tall ? 2 : 0) - (att && has(m.p, 'aerial') ? 3 : 0);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    if (best) out.set(best, [clamp(x, 1, PW - 1), clamp(y, 1, PH - 1)]);
  }
  return out;
}
