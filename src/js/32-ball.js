const GF = 4.2,
  KG = 0.005,
  KA = 0.012,
  THROW_H = 2.1; /* metres up a throw-in leaves the hands */
function phys(b) {
  if (b.h > 0 || b.vh > 0) {
    b.vh -= 9.8 * DT;
    b.h += b.vh * DT;
    if (b.h <= 0) {
      b.h = 0;
      if (b.vh < -1.5) {
        /* a lofted pass dies on the grass at its first bounce and sits up for whoever gets there */
        const dead = b.land && !b.land.b ? ((b.land.b = 1), 0.55) : 0.85;
        b.vh = -b.vh * 0.5;
        b.vx *= dead;
        b.vy *= dead;
      } else b.vh = 0;
    }
  }
  const sp = hyp(b.vx, b.vy);
  if (sp <= 0) return;
  if (b.spin && sp > 3) {
    b.vx += (-b.vy / sp) * b.spin * DT;
    b.vy += (b.vx / sp) * b.spin * DT;
    b.spin *= 0.985;
  }
  const air = b.h > 0.05,
    ns = Math.max(0, sp - ((air ? 0 : GF) + sp * sp * (air ? KA : KG)) * DT);
  b.vx *= ns / sp;
  b.vy *= ns / sp;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  b.rot += ns * DT * 1.6;
}
const groundV = (D, va) => {
  let v = Math.sqrt(va * va + 2 * GF * D);
  v = Math.sqrt(va * va + 2 * (GF + KG * v * v * 0.5) * D);
  return v;
};
/* where a struck ball is, sideways from its line, once it has travelled D along it: a dry run of the physics */
function curlMiss(ox, oy, an, v, vh, spin, D) {
  const s = {
      x: ox,
      y: oy,
      h: vh > 0 ? 0.15 : 0,
      vx: Math.cos(an) * v,
      vy: Math.sin(an) * v,
      vh,
      spin,
      rot: 0
    },
    ux = Math.cos(an),
    uy = Math.sin(an);
  for (let i = 0; i < 300; i++) {
    phys(s);
    const along = (s.x - ox) * ux + (s.y - oy) * uy;
    if (along >= D || hyp(s.vx, s.vy) < 0.5) return [(s.y - oy) * ux - (s.x - ox) * uy, along];
  }
  return [0, D];
}
/* what the ball remembers about the last pass (where it should land, how well it was struck, what sort of cross):
   forgotten when a shot is struck or play restarts, so nothing carries over into the next moment */
function forgetPass(b) {
  b.land = null;
  b.pq = null;
  b.whip = false;
  b.cross = false;
  b.cut = false;
}
function launch(b, ox, oy, tx, ty, v, vh, spin) {
  /* aim off so spin curls the ball back onto the target: try the strike, see where it ends up sideways, correct */
  const D = hyp(tx - ox, ty - oy) || 1,
    to = Math.atan2(ty - oy, tx - ox);
  let an = to;
  if (spin)
    for (let k = 0; k < 3; k++) {
      const [side, along] = curlMiss(ox, oy, an, v, vh, spin, D),
        /* where it went, as an angle from the striker, against where we wanted it */
        got = an + Math.atan2(side, Math.max(1, along));
      an -= got - to;
    }
  b.vx = Math.cos(an) * v;
  b.vy = Math.sin(an) * v;
  b.vh = vh;
  b.h = vh > 0 ? 0.15 : 0;
  b.spin = spin || 0;
}
/* which cross: driven to a man attacking the near post, whipped into a gap between keeper and back line,
   or floated high to the far post and the big men */
function crossType(m, tx, ty, recv, pas) {
  const gx = oppGX(m.ti),
    dl = Math.abs(gx - tx),
    near = Math.sign(ty - PH / 2) === Math.sign(m.y - PH / 2) && Math.abs(ty - PH / 2) < 7;
  if (recv && recv.box === 'near' && near && dl < 9) return 'driven';
  let crowd = 0;
  for (const q of M.ms) if (q.ti !== m.ti && !q.gk && hyp(q.x - tx, q.y - ty) < 5) crowd++;
  const tall = recv && (recv.p.tall || has(recv.p, 'aerial')),
    good = (pas + tecOf(m.p)) / 2 + (has(m.p, 'crosser') ? 10 : 0);
  if (good >= 58 && dl >= 4 && dl <= 13 && crowd <= 1 && !tall) return 'whip';
  return 'float';
}
/* a pass bent round a defender standing on the straight line: only a good technician tries it */
function bendRound(m, ox, oy, tx, ty, tq) {
  if (tq < 0.65) return 0;
  const D = hyp(tx - ox, ty - oy) || 1,
    nx = -(ty - oy) / D,
    ny = (tx - ox) / D;
  let best = null;
  for (const q of M.ms) {
    if (q.ti === m.ti) continue;
    const along = ((q.x - ox) * (tx - ox) + (q.y - oy) * (ty - oy)) / D;
    if (along < 3 || along > D - 3) continue;
    const side = (q.x - ox) * nx + (q.y - oy) * ny;
    if (Math.abs(side) < 1.5 && (!best || Math.abs(side) < Math.abs(best))) best = side;
  }
  if (best == null) return 0;
  /* the path bows away from him: spin towards his side makes it start wide and come back */
  return (best >= 0 ? 1 : -1) * (2 + 3 * (tq - 0.65) * 2.8);
}
function kick(m, tx, ty, recv, kind, va) {
  emit('pass', { m, tx, ty, recv, kind });
  const b = M.ball,
    opp = nearOpp(m),
    press = opp ? d2(opp, m) : 9;
  const pas = pasOf(m),
    sk = m.sparkKick ? 0.8 - (0.4 * pas) / 100 : 1;
  m.sparkKick = false;
  const err =
    (kind === 'throw' ? 0.6 : 1) * sk * Math.pow(1 - pas / 100, 1.3) * 0.4 +
    (press < 2 ? 0.05 + (1 - m.p.ps.cmp) * 0.07 : 0) -
    (m.p.form || 0) * 0.015 +
    (kind === 'long' || kind === 'cross' ? 0.03 : kind === 'clear' ? 0.25 : 0) +
    PREF.legs.pass * tiredOf(m) -
    (kind === 'cross' && has(m.p, 'crosser') ? 0.03 : 0) -
    (m.setKick && has(m.p, 'dead') ? 0.05 : 0) -
    (m.setKick ? (tecOf(m.p) - 50) / 1500 : 0);
  m.setKick = false;
  const D = hyp(tx - b.x, ty - b.y),
    an = Math.atan2(ty - b.y, tx - b.x) + rnd(-err, err),
    pw = 1 + rnd(-1, 1) * (1 - pas / 100) * 0.2;
  tx = b.x + Math.cos(an) * D;
  ty = b.y + Math.sin(an) * D;
  b.cross = kind === 'cross';
  /* pass quality: a poor passer's ball bobbles and skips, and is harder to control */
  b.pq = kind === 'clear' ? 0.2 : pas / 100;
  b.cut = kind === 'cutback';
  if (b.cross) M.lastCross = { m, t: M.t };
  /* curl is a choice: he bends it when it gets him something, and how much depends on his technique */
  const tq = tecOf(m.p) / 100,
    ct = kind === 'cross' ? crossType(m, tx, ty, recv, pas) : null;
  b.whip = ct === 'whip';
  if (kind === 'cross' || kind === 'long' || kind === 'clear') {
    /* a floated cross is a high, slower arc; a whipped one comes in lower and quicker, a driven one flat and hard.
       Air drag is counted, so the ball comes down where it was aimed */
    const land = D * (kind === 'cross' ? 1 : 0.92),
      vh =
        kind !== 'cross'
          ? clamp(land * 0.26, 5, 10.5)
          : ct === 'whip'
            ? clamp(land * 0.2, 4.5, 8)
            : ct === 'driven'
              ? clamp(land * 0.12, 2.5, 4.5)
              : clamp(land * 0.32, 7, 12.5),
      T = (2 * vh) / 9.8,
      vFly = (Math.exp(KA * land) - 1) / (KA * T);
    /* an in-swinger when his strong foot is on the inside, an out-swinger when it isn't: big bend only when whipped */
    const sgn = (Math.sign(PH / 2 - b.y) * -dir(m.ti) || 1) * (footIn(m.p, m.y, m.ti) ? 1 : -1),
      spin =
        kind === 'cross'
          ? sgn * (ct === 'whip' ? 2.5 + 3 * tq : 0.4 + 0.6 * tq)
          : kind === 'long'
            ? bendRound(m, b.x, b.y, tx, ty, tq)
            : 0;
    launch(b, b.x, b.y, tx, ty, vFly * pw, vh, spin);
  } else if (kind === 'throw') {
    /* from both hands over his head, in an arc that comes down at the other man's knees */
    const v = clamp(6 + D * 0.5, 8, 12.5) * pw,
      T = Math.max(0.2, (Math.exp(KA * D) - 1) / (KA * v));
    launch(b, b.x, b.y, tx, ty, v, (0.6 - THROW_H + 4.9 * T * T) / T, 0);
    b.h = THROW_H;
  } else
    launch(
      b,
      b.x,
      b.y,
      tx,
      ty,
      groundV(D, va || (kind === 'driven' || kind === 'cutback' ? rnd(6, 8) : rnd(2.5, 4.5))) * pw,
      kind === 'driven' ? rnd(0, 1.5) : 0,
      kind === 'driven' ? bendRound(m, b.x, b.y, tx, ty, tq) : 0
    );
  b.owner = null;
  b.last = m;
  b.defl = null;
  b.lastT = M.t;
  b.recv = recv;
  /* the pass a goal may come from: an assist, unless the other side touches it first */
  M.pass = { m, t: M.t };
  b.land =
    kind === 'long' || kind === 'clear' || kind === 'cross'
      ? { x: tx, y: ty, ti: m.ti, cross: kind === 'cross', ny: m.y < PH / 2 ? -1 : 1 }
      : null;
  b.kid++;
  if (M.hands === m) M.hands = null;
  /* a cross hit with a full-back right in front of him is often blocked, and off the defender behind it goes */
  if (
    b.cross &&
    fx(b.x, m.ti) > PW - 22 &&
    opp &&
    !opp.gk &&
    press < 2.2 &&
    fx(opp.x, m.ti) > fx(m.x, m.ti) - 0.5 &&
    R() < 0.3 + (1 - m.p.pas / 100) * 0.2
  ) {
    b.vx = dir(m.ti) * rnd(10, 15);
    b.vy = (b.y < PH / 2 ? -1 : 1) * rnd(0, 4);
    b.vh = rnd(1, 4);
    b.cross = false;
    b.recv = null;
    b.last = opp;
    emit('deflect', { m: opp });
    if (chat() || R() < 0.4)
      say(pick([`Blocked by ${opp.p.name}!`, `${opp.p.name} gets in the way of the cross.`]));
  }
  b.off = M.ms.filter(t => t.ti === m.ti && t !== m && offsidePos(t, m.ti, b.x));
  b.offKid = b.kid;
  if (!m.gk && m.sl[2] !== 'DF' && kind !== 'cross' && fx(m.x, m.ti) > 48 && R() < m.p.wr * 0.55) {
    const ll = lastLine(m.ti),
      px = clamp(Math.max(fx(m.x, m.ti) + 10, ll + rnd(2, 8)), 10, PW - 5);
    m.run = rnd(1.6, 2.6);
    m.rx = m.ti ? PW - px : px;
    m.ry = clamp(m.y + (PH / 2 - m.y) * 0.4 + rnd(-4, 4), 3, PH - 3);
    m.box = null;
  }
}
const nearOpp = m => M.ms.filter(o => o.ti !== m.ti).sort((a, c) => d2(a, m) - d2(c, m))[0];
