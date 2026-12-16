/* ---------- set pieces & restarts: the ball waits, the taker walks over, the others get set ---------- */
const inBox = (m, ti) => Math.abs(m.x - ownGX(ti)) < 16.5 && Math.abs(m.y - PH / 2) < 20.2;
function setRestart(type, ti, x, y, taker, min) {
  const b = M.ball;
  /* the booking held back while advantage was played */
  if (M.lateCard) {
    const lc = M.lateCard;
    M.lateCard = null;
    if (M.ms.includes(lc.m)) card(lc.m, lc.through);
  }
  M.possTi = ti;
  M.counter = null;
  Object.assign(b, {
    vx: 0,
    vy: 0,
    h: 0,
    vh: 0,
    owner: null,
    shot: null,
    recv: null,
    cross: false,
    spin: 0,
    off: null,
    thrower: null
  });
  forgetPass(b);
  b.kid++;
  const fetch =
    (type === 'throw' || type === 'corner') && hyp(b.x - x, b.y - y) < 9 && hyp(b.x - x, b.y - y) > 0.6;
  if (!fetch) {
    b.x = x;
    b.y = y;
  }
  M.hands = null;
  if (!taker) {
    const team = M.ms.filter(m => m.ti === ti && !m.gk && m.stun <= 0);
    taker = team.sort((a, c) => hyp(a.x - x, a.y - y) - hyp(c.x - x, c.y - y))[0];
  }
  M.rs = { type, ti, x, y, taker, t: 0, min, pos: new Map(), offer: new Map(), carry: !fetch };
  b.last = taker;
  for (const m of M.ms) {
    m.cx = null;
    m.run = 0;
    m.head = false;
  }
  if (type === 'corner') cornerShape();
  if (type === 'throw') throwShape();
  if (type === 'pen') penShape(ti);
}
function throwIn() {
  emit('restart', { type: 'throw' });
  const b = M.ball,
    ti = b.last ? 1 - b.last.ti : 0,
    x = clamp(M.outX != null ? M.outX : b.x, 1, PW - 1),
    y = b.y < PH / 2 ? 0.3 : PH - 0.3;
  const t = M.ms
    .filter(m => m.ti === ti && !m.gk)
    .sort((a, c) => hyp(a.x - x, a.y - y) - hyp(c.x - x, c.y - y))[0];
  /* a switched-on, eager player sometimes takes it quick */
  const quick = R() < t.p.aw * t.p.wr * 0.45;
  setRestart('throw', ti, x, y, t, quick ? 0.5 : rnd(1.2, 1.9));
  if (quick && chat()) say(`${t.p.name} grabs it for a quick throw.`);
}
function goalKick(ti) {
  emit('restart', { type: 'gkick' });
  setRestart('gk', ti, ownGX(ti) + dir(ti) * 5.5, PH / 2 + rnd(-6, 6), M.gks[ti], rnd(2.2, 3.2));
}
function corner(ti, y) {
  emit('restart', { type: 'corner' });
  const gx = oppGX(ti),
    side = y < PH / 2 ? 0.4 : PH - 0.4;
  const cx = gx - dir(ti) * 0.4;
  let t = M.ms
    .filter(m => m.ti === ti && !m.gk && m.sl[2] !== 'DF')
    .sort((a, c) => hyp(a.x - cx, a.y - side) - hyp(c.x - cx, c.y - side))
    .slice(0, 3)
    .sort(
      (a, c) =>
        c.p.pas +
        0.6 * tecOf(c.p) +
        (has(c.p, 'dead') ? 15 : 0) -
        a.p.pas -
        0.6 * tecOf(a.p) -
        (has(a.p, 'dead') ? 15 : 0)
    )[0];
  t = chosenTaker(ti, 'corner') || t;
  setRestart('corner', ti, gx - dir(ti) * 0.4, side, t, rnd(2.6, 3.4));
  say(
    pick([
      `Corner to ${M.teams[ti].name}.`,
      `Off the defender, corner.`,
      `${t.p.name} jogs over to take the corner.`
    ])
  );
}
function cornerShape() {
  const R_ = M.rs,
    ti = R_.ti,
    gx = oppGX(ti),
    dr = dir(ti),
    pos = R_.pos;
  const att = M.ms.filter(m => m.ti === ti && !m.gk && m !== R_.taker),
    df = att.filter(m => m.sl[2] === 'DF').sort((a, c) => (c.p.tall ? 1 : 0) - (a.p.tall ? 1 : 0));
  const up = new Set([...att.filter(m => m.sl[2] !== 'DF'), ...df.slice(0, 2)]);
  let back = 0;
  for (const m of att) {
    if (up.has(m) && up.size > 6 && m.sl[2] === 'MF' && !R_.edge) {
      R_.edge = m;
      pos.set(m, [gx - dr * rnd(18, 22), PH / 2 + rnd(-8, 8)]);
      continue;
    }
    if (up.has(m)) pos.set(m, [gx - dr * rnd(3.5, 12), PH / 2 + rnd(-8, 8)]);
    else {
      pos.set(m, [PW / 2 - dr * (6 + back * 8), PH / 2 + (back % 2 ? -10 : 10)]);
      back++;
    }
  }
  const T = M.teams[ti];
  if (T.sp && T.sp.crn === 'short' && R_.taker) {
    const sh = att.find(m => m.sl[2] === 'MF' && m !== R_.edge);
    if (sh) pos.set(sh, [R_.taker.x - dr * 7, R_.taker.y + (R_.taker.y < PH / 2 ? 5 : -5)]);
  }
  const inside = att.filter(m => pos.get(m) && Math.abs(pos.get(m)[0] - gx) < 14);
  const def = M.ms.filter(m => m.ti !== ti && !m.gk).sort((a, c) => c.p.tac + c.p.sta - (a.p.tac + a.p.sta));
  const outlet = def.filter(m => m.sl[2] === 'FW')[0];
  def.forEach((m, i) => {
    if (m === outlet) {
      pos.set(m, [PW / 2 + dr * -3, PH / 2 + rnd(-6, 6)]);
      return;
    }
    const a = inside[i];
    if (a) {
      const [x, y] = pos.get(a);
      pos.set(m, [x + dr * 1.1, y + rnd(-0.6, 0.6)]);
    } else pos.set(m, [gx - dr * rnd(4, 7), PH / 2 + rnd(-7, 7)]);
  });
}
/* who stands where while the ball is dead, or while a keeper holds it */
function restartShape() {
  const rs = M.rs,
    b = M.ball;
  if (rs) {
    const gx = rs.carry ? rs.x : b.x,
      gy = rs.carry ? rs.y : b.y;
    rs.taker.tx = gx;
    rs.taker.ty = gy;
    rs.taker.spd = hyp(rs.taker.x - gx, rs.taker.y - gy) > 3 ? 0.9 : 0.5;
    for (const m of M.ms) {
      if (m === rs.taker) continue;
      /* opponents give the taker room: the wall stands at its 9 metres, markers too */
      const room =
        m.ti !== rs.ti ? (rs.type === 'throw' ? 3 : rs.type === 'free' || rs.type === 'corner' ? 9 : 0) : 0;
      const p = rs.pos.get(m) || rs.offer.get(m);
      if (p) {
        m.tx = p[0];
        m.ty = p[1];
        if (room) keepOff(m, rs.x, rs.y, room);
        m.spd = hyp(m.x - m.tx, m.y - m.ty) > 4 ? 1 : 0.6;
        continue;
      }
      if (m.gk) continue;
      if (m.ti !== rs.ti) {
        if (room) keepOff(m, rs.x, rs.y, room);
        if (rs.type === 'gk') {
          const lim = 17.5;
          if (Math.abs(m.tx - ownGX(rs.ti)) < lim) m.tx = ownGX(rs.ti) + dir(rs.ti) * (lim + rnd(0, 3));
        }
      } else if (hyp(m.tx - rs.x, m.ty - rs.y) < 3) m.ty += m.ty < rs.y ? -4 : 4;
    }
  }
  if (M.hands) {
    const k = M.hands;
    k.tx = k.x;
    k.ty = k.y;
    k.spd = 0;
    for (const m of M.ms) if (m.ti !== k.ti) keepOff(m, k.x, k.y, 8);
  }
}
function keepOff(m, cx, cy, r) {
  const d = hyp(m.tx - cx, m.ty - cy);
  if (d < r) {
    const a = d > 0.1 ? Math.atan2(m.ty - cy, m.tx - cx) : Math.atan2(PH / 2 - cy, ownGX(m.ti) - cx);
    m.tx = cx + Math.cos(a) * r;
    m.ty = clamp(cy + Math.sin(a) * r, 1, PH - 1);
  }
}
function rsTick() {
  const rs = M.rs,
    b = M.ball,
    t = rs.taker;
  rs.t += DT;
  b.vx = b.vy = 0;
  if (!rs.carry) {
    if (hyp(t.x - b.x, t.y - b.y) < 1.1 || rs.t > 6) {
      rs.carry = true;
    } else return;
  }
  b.x = t.x;
  b.y = t.y;
  if (hyp(t.x - rs.x, t.y - rs.y) < 1.2) {
    b.x = rs.x;
    b.y = rs.y;
  }
  let late = 0;
  for (const [m, p] of rs.pos) if (hyp(m.x - p[0], m.y - p[1]) > 3) late++;
  /* the taker waits until the opponents have backed off (a quick throw needs only a little room) */
  const room = rs.type === 'throw' ? 2 : rs.type === 'free' || rs.type === 'corner' ? 7.5 : 0,
    crowd = room && M.ms.some(m => m.ti !== rs.ti && !m.gk && hyp(m.x - rs.x, m.y - rs.y) < room);
  if ((rs.t < rs.min || hyp(t.x - rs.x, t.y - rs.y) > 1.2 || late > 2 || crowd) && rs.t < 9) return;
  t.x = rs.x;
  t.y = rs.y;
  M.rs = null;
  b.owner = t;
  b.last = t;
  b.lastT = M.t;
  t.cd = 0;
  t.stun = 0;
  for (const m of M.ms) m.rt = Math.min(m.rt, R() * 0.4);
  if (rs.type === 'pen') {
    say(`${t.p.name} steps up...`, '🎯');
    t.pen = true;
    shoot(t);
  } else if (rs.type === 'free' && rs.direct && fkShoots(t)) {
    say(pick([`${t.p.name} goes for goal from the free kick!`, `${t.p.name} has a go!`]), '🎯');
    t.fk = true;
    shoot(t);
  } else if (rs.type === 'free' && (rs.direct || rs.crossy)) setCross(t);
  else if (rs.type === 'throw') throwBall(t);
  else if (rs.type === 'corner') cornerKick(t);
  else {
    M.gkTake = rs.type === 'gk';
    /* from a dead ball he plays it: no dribbling off a free kick */
    M.deadBall = rs.type === 'free';
    decide(t);
    M.gkTake = M.deadBall = false;
  }
  b.off = null;
}
function throwBall(m) {
  anim(m, 'ti', 0.3);
  const b = M.ball,
    ti = m.ti,
    dr = dir(ti);
  /* he has a look round first, then picks from the team-mates he has seen, the same way as in open play */
  lookUp(m, true);
  const opts = [];
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.gk) continue;
    const d = d2(t, b);
    if (d < 3 || d > 17) continue;
    const o = nearOpp(t),
      free = Math.min(o ? d2(o, t) : 9, 7) / 7,
      prog = clamp((t.x - b.x) * dr, -10, 12),
      v = free * free * (1 + prog * 0.03);
    if (v > 0.15) opts.push({ k: 'pass', kind: 'pass', t, v });
  }
  /* down the line is always there, worth about as much as a marked man */
  opts.push({ k: 'pass', kind: 'long', t: null, v: 0.15 });
  const opp = nearOpp(m),
    best = sideChoose(m, opts, opp ? d2(opp, m) : 9).t;
  if (best) {
    kick(m, ...aimAt(m, best, 0.3), best, 'pass', 2.5);
    if (chat() && R() < 0.25) say(`${m.p.name} throws it to ${best.p.name}.`);
  } else {
    const tx = clamp(b.x + dr * 10, 2, PW - 2),
      ty = b.y < 1 ? 7 : PH - 7;
    /* down the line: the team-mate nearest that spot goes for it */
    const mate = M.ms
      .filter(t => t.ti === ti && t !== m && !t.gk)
      .sort((a, c) => hyp(a.x - tx, a.y - ty) - hyp(c.x - tx, c.y - ty))[0];
    kick(m, tx, ty, mate || null, 'pass', 3);
    if (chat() && R() < 0.4) say(`${m.p.name} throws it down the line.`);
  }
  /* the thrower may not touch it again until someone else has */
  b.thrower = m;
  m.x += 0;
  m.y = clamp(m.y, 0.3, PH - 0.3);
}
function cornerKick(m) {
  const ti = m.ti,
    gx = oppGX(ti),
    dr = dir(ti),
    T = M.teams[ti],
    near = m.y < PH / 2 ? -1 : 1;
  /* the manager's routine, or the taker's own choice */
  let mode = (T.sp && T.sp.crn) || 'auto';
  if (mode === 'auto') mode = R() < 0.1 ? 'short' : R() < 0.45 ? 'near' : 'far';
  if (mode === 'short' && M.ms.some(t => t.ti === ti && t !== m && d2(t, m) < 14)) {
    decide(m);
    return;
  }
  if (mode === 'near' || mode === 'far') {
    const px = gx - dr * (mode === 'near' ? rnd(3, 6) : rnd(5, 9)),
      py = PH / 2 + near * (mode === 'near' ? rnd(1.5, 4.5) : -rnd(1, 5));
    m.setKick = true;
    kick(m, px, py, null, 'cross');
    if (M.lastCross) M.lastCross.set = true;
    if (chat())
      say(
        mode === 'near' ? `${m.p.name} drives it to the near post…` : `${m.p.name} floats it to the far post…`
      );
    return;
  }
  /* aim for the tallest or best finisher, with a bit of luck; scores are drawn once, so the pick is the same in every browser */
  let tg = null,
    best = -Infinity;
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.gk || Math.abs(t.x - gx) >= 14) continue;
    const v = (t.p.tall ? 1 : 0) + t.p.sho / 100 + R();
    if (v > best) {
      best = v;
      tg = t;
    }
  }
  if (R() < 0.12 && M.ms.some(t => t.ti === ti && t !== m && d2(t, m) < 14)) {
    decide(m);
    return;
  }
  const cx = tg ? tg.x : gx - dr * rnd(5, 10),
    cy = tg ? tg.y : PH / 2 + rnd(-5, 5);
  m.setKick = true;
  kick(m, cx, cy, tg || null, 'cross');
  if (M.lastCross) M.lastCross.set = true;
  if (chat()) say(tg ? `${m.p.name} swings it in toward ${tg.p.name}…` : `${m.p.name} whips the corner in.`);
}
/* a direct free kick: the manager's instruction, or the taker's own judgement */
function fkShoots(t) {
  const T = M.teams[t.ti],
    mode = (T.sp && T.sp.fkMode) || 'auto';
  if (mode === 'shoot') return true;
  if (mode === 'cross') return false;
  const D = hyp(oppGX(t.ti) - t.x, PH / 2 - t.y),
    fan = has(t.p, 'rocket') || has(t.p, 'finesse') || has(t.p, 'dead') ? 0.3 : 0;
  return (
    R() <
    clamp(0.35 + (t.p.sho - 55) / 70 + fan - Math.max(0, D - 22) / 25 + 0.15 * (t.p.ps.ego - 0.5), 0.1, 0.92)
  );
}
/* a free kick swung into the box: aimed at the tall men and finishers */
function setCross(m) {
  const ti = m.ti,
    gx = oppGX(ti),
    dr = dir(ti);
  let tg = null,
    best = -Infinity;
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.gk || Math.abs(t.x - gx) >= 18) continue;
    const v = (t.p.tall ? 1 : 0) + t.p.sho / 100 + R();
    if (v > best) {
      best = v;
      tg = t;
    }
  }
  m.setKick = true;
  kick(m, tg ? tg.x : gx - dr * rnd(6, 11), tg ? tg.y : PH / 2 + rnd(-6, 6), tg, 'cross');
  if (M.lastCross) M.lastCross.set = true;
  if (chat())
    say(tg ? `${m.p.name} floats it in toward ${tg.p.name}…` : `${m.p.name} whips the free kick in.`);
}
/* keeper who holds the ball: wait, then roll it out or kick it long */
