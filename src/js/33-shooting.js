/* ---------- finishing: pick a spot, hit it as well as you can, and the keeper has to actually get there ---------- */
const GW = 3.66,
  BAR = 2.44,
  /* how hard a curler bends, and what technique adds */
  CURL = 10,
  CURL_TEC = 7;
/* a struck ball's path to the goal line: a dry run of the real physics, so what's worked out here is what happens */
function flight(b, gx, vx, vy, vh, spin, h0) {
  const s = { x: b.x, y: b.y, h: h0, vx, vy, vh, spin, rot: 0 },
    P = [];
  for (let i = 1; i < 150; i++) {
    phys(s);
    P.push({ t: i * DT, x: s.x, y: s.y, h: s.h });
    if (s.x <= 0 || s.x >= PW) return { P, y: s.y, h: s.h, t: i * DT, in: true };
    if (hyp(s.vx, s.vy) < 1) break;
  }
  return { P, y: s.y, h: s.h, t: P.length * DT, in: false };
}
/* how to strike it so that it crosses the line at (ty, hT): try, see where it ends up, correct.
   A skidding shot is hit along the grass, so its height looks after itself */
function strikeFor(b, gx, ty, hT, v, spin, h0, skid) {
  const D = hyp(gx - b.x, ty - b.y) || 1,
    t0 = (D / v) * 1.12;
  let aim = ty,
    vh = skid ? SKID_VH : clamp((hT - h0 + 4.9 * t0 * t0) / t0, -4, 14),
    F,
    vx,
    vy;
  for (let n = 0; n < 5; n++) {
    const an = Math.atan2(aim - b.y, gx - b.x);
    vx = Math.cos(an) * v;
    vy = Math.sin(an) * v;
    F = flight(b, gx, vx, vy, vh, spin, h0);
    if (!F.in || n === 4) break;
    aim += ty - F.y;
    if (!skid) vh = clamp(vh + (hT - F.h) / F.t, -4, 14);
  }
  return { vx, vy, vh, spin, F };
}
const SKID_VH = 1.1,
  GK_BODY = 0.8,
  GK_LINE = 0.3 /* how close to his own goal line a keeper goes */,
  GK_UP = 2.75; /* as high as a keeper gets his hands */
/* the keeper against that path: he sees it, reacts, covers ground, then dives. Finds the point where he gets
   closest to the ball; mg is how far he falls short there (negative = he gets to it) */
function keeperMeet(k, F, kind) {
  const p = k.p,
    X = PREF.keeper,
    b = M.ball,
    /* out quickly and big in front of the shooter, he blocks more than standing on his line */
    near = k.stun > 0 ? 0 : clamp((X.blockAt - hyp(b.x - k.x, b.y - k.y)) / (X.blockAt - 2), 0, 1),
    body = GK_BODY + X.cover * Math.max(0, p.rch - 20) + X.block * near * (0.5 + (0.5 * p.ref) / 100),
    cat = has(p, 'cat'),
    react = 0.33 - p.ref / 600 - (cat ? 0.07 : 0) + (kind === 'curl' ? 0.04 : 0) + Math.max(0, k.stun),
    legs = 3 + (p.pac / 100) * 2.4;
  let best = null;
  for (const q of F.P) {
    const ta = q.t - react;
    /* too high, or already over the line */
    if (q.h > GK_UP || q.x < 0.2 || q.x > PW - 0.2) continue;
    const reach =
        /* before he can react, only his body is in the way */
        Math.min(
          body + Math.max(0, ta) * (3.4 + (p.ref / 100) * 3.4),
          2.6 + (p.rch / 100) * 1.1 + (cat ? 0.3 : 0)
        ) +
        Math.max(0, ta - 0.5) * legs,
      mg = hyp(q.x - k.x, q.y - k.y) + (q.h < 0.45 ? 0.25 : q.h > 1.85 ? 0.35 : 0) - reach;
    if (!best || mg < best.mg) best = { mg, t: q.t, x: q.x, y: q.y, h: q.h, react };
  }
  return best || { mg: 3, t: F.t, x: F.P[F.P.length - 1].x, y: F.y, h: F.h, react };
}
/* a chip: over the keeper, down again under the bar. The flattest one that clears him, or none if there's no room */
function chipFor(b, gx, ty, hT, k) {
  for (const v of [17, 15, 13.5, 12, 11]) {
    const S = strikeFor(b, gx, ty, hT, v, 0, 0.15);
    if (S.F.in && S.F.P.every(q => Math.abs(q.x - k.x) > 1.1 || q.h > 2.9)) return { ...S, v };
  }
  return null;
}
/* he gets there, but it's too hard or his touch is off: it goes through him, slower. Only when it was going in */
function squirms(b, k, tip) {
  const X = PREF.squirm,
    pace = hyp(b.vx, b.vy),
    p = clamp(
      X.base + X.pace * Math.max(0, pace - 17) + X.hands * (60 - k.p.hnd) + (tip ? X.tip : 0),
      0.005,
      X.max
    );
  if (R() >= p) return false;
  const vx = b.vx * 0.55,
    vy = b.vy * 0.55,
    vh = Math.min(b.vh, 1) * 0.5,
    F = flight(b, ownGX(k.ti), vx, vy, vh, 0, b.h);
  if (!F.in || Math.abs(F.y - PH / 2) > GW - 0.3 || F.h > BAR - 0.2) return false;
  Object.assign(b, { vx, vy, vh });
  return true;
}
/* a save he can't hold: his hands change where the ball goes. Round the nearest post or over the bar when it's
   close enough to one, otherwise out to the side and away from his goal. Tried out first, so a ball he has
   pushed away never ends up in his own net */
function pushAway(b, k, out) {
  const gx = ownGX(k.ti),
    dr = dir(k.ti),
    sg = Math.sign(b.y - PH / 2) || 1,
    v = hyp(b.vx, b.vy),
    room = Math.max(0.2, Math.abs(gx - b.x)),
    a = R(),
    c = R(),
    clear = () => {
      const F = flight(b, gx, b.vx, b.vy, b.vh, 0, b.h);
      return !F.in || Math.abs(F.y - PH / 2) > GW + 0.35 || F.h > BAR + 0.25;
    };
  if (out) {
    const vx = -dr * clamp(v * (0.35 + 0.2 * a), 3, 9),
      T = room / Math.abs(vx),
      side = (GW + 0.7 + 1.5 * c - Math.abs(b.y - PH / 2)) / T,
      up = (BAR + 0.7 - b.h + 4.9 * T * T) / T;
    /* the way that asks the least of his hands */
    b.vx = vx;
    if (b.h > 1.3 && up < 9 && up < side) {
      b.vy *= 0.5;
      b.vh = up;
    } else {
      b.vy = sg * side;
      b.vh = 1 + 2 * c;
    }
    if (Math.min(side, b.h > 1.3 ? up : 99) < 10 && clear()) return;
  }
  b.vx = dr * (2 + 0.15 * v + 2.5 * a);
  b.vy = sg * (5 + 4 * c);
  b.h = Math.max(0.3, Math.min(b.h, 1.2));
  b.vh = 2.5;
}
/* how good he is from the spot */
const penSkill = p =>
  p.sho +
  25 * p.ps.cmp +
  (has(p, 'rocket') ? 12 : 0) +
  (has(p, 'finesse') ? 12 : 0) +
  (has(p, 'dead') ? 15 : 0) -
  (has(p, 'nervy') ? 15 : 0);
/* a penalty: the taker picks a side, the keeper guesses one. A right guess saves it some of the time */
function penPlan(m, k) {
  const sho = m.p.sho / 100,
    side = R() < 0.5 ? -1 : 1,
    g = R() < (has(k.p, 'cat') ? 0.58 : 0.5) ? side : -side;
  let out, ty, hT;
  if (R() < 0.03 + (1 - sho) * 0.08 + (1 - m.p.ps.cmp) * 0.06 + (has(m.p, 'nervy') ? 0.08 : 0)) {
    out = 'miss';
    if (R() < 0.4) {
      ty = PH / 2 + side * rnd(1, 3);
      hT = rnd(2.7, 3.4);
    } else {
      ty = PH / 2 + side * rnd(3.9, 4.8);
      hT = rnd(0.3, 1.5);
    }
  } else {
    ty = PH / 2 + side * rnd(1.6, 3.2);
    hT = rnd(0.2, 1.7);
    out = g === side && R() < clamp(0.25 + (k.p.ref - 50) / 150, 0.15, 0.55) ? 'save' : 'goal';
  }
  return { out, ty, hT, v: 23 + sho * 8, ky: PH / 2 + g * 2.6 };
}
function shoot(m) {
  const b = M.ball,
    ti = m.ti,
    gx = oppGX(ti),
    D = hyp(gx - b.x, PH / 2 - b.y),
    k = M.gks[1 - ti],
    press = d2(nearOpp(m), m),
    sho = m.p.sho / 100;
  M.shots[ti]++;
  const spread =
    ((1 - sho) * 3.8 +
      D * 0.075 +
      Math.max(0, D - 20) * 0.15 * (has(m.p, 'rocket') ? 0.35 : 1) +
      (press < 2 ? 0.9 : 0) * (1.3 - 0.6 * m.p.ps.cmp) +
      (m.head ? (has(m.p, 'aerial') ? 0.2 : 0.55) : 0) +
      PREF.legs.shot * tiredOf(m)) *
    (has(m.p, 'poacher') && D < 12 ? 0.65 : 1) *
    (has(m.p, 'nervy') && D < 14 ? 1.45 : 1) *
    (1 - 0.1 * (m.p.form || 0)) *
    (m.fk ? (has(m.p, 'dead') ? 1.05 : has(m.p, 'finesse') || has(m.p, 'rocket') ? 1.25 : 1.6) : 1) *
    (m.sparkKick ? 0.85 - (0.3 * m.p.sho) / 100 : 1) *
    /* a good finisher picks his spot better */
    (1.2 - 0.5 * sho);
  const spk = m.sparkKick,
    wasFk = m.fk;
  m.sparkKick = false;
  m.fk = false;
  const kd = Math.abs(k.x - gx),
    tec = tecOf(m.p) / 100,
    h0 = m.head ? 1.9 : 0.15,
    vOf = kind =>
      kind === 'head'
        ? rnd(12, 15)
        : kind === 'placed'
          ? 16 + sho * 9
          : kind === 'curl'
            ? 19 + sho * 8
            : 23 + sho * 14,
    /* how far off his spot each kind tends to go */
    offOf = kind =>
      spread *
      (kind === 'placed'
        ? 0.75
        : kind === 'curl'
          ? 1.1 - 0.35 * tec
          : kind === 'chip'
            ? 1.15 - 0.6 * tec
            : 1),
    /* a curler starts outside the post and bends in towards the middle */
    bend = ty =>
      -Math.sign(ty - PH / 2 || 1) * dir(ti) * (CURL + CURL_TEC * tec + (has(m.p, 'finesse') ? 2 : 0));
  /* choose a spot: weigh the chance of hitting the target against the chance the keeper gets there. Poor finishers pick safer spots and misjudge it */
  const inset = 0.35 + (1 - sho) * 1.1,
    side0 = b.y - PH / 2,
    /* curled round the keeper into the far corner with the inside of the foot: technique matters most */
    canCurl =
      !m.head &&
      D > (has(m.p, 'finesse') || cutting(m) || m.fk ? 12 : 14) &&
      (has(m.p, 'finesse') || (m.fk && has(m.p, 'dead')) || tecOf(m.p) + 0.5 * m.p.sho > 82) &&
      (has(m.p, 'finesse') || m.fk || Math.abs(side0) < 4 || footIn(m.p, m.y, m.ti)),
    cands = [];
  for (const side of [-1, 1])
    for (const h of [0.25, 1, 1.95]) {
      const ty = PH / 2 + side * (GW - inset);
      cands.push({ ty, h, kind: m.head ? 'head' : D < 15 && h < 1.5 ? 'placed' : 'blast' });
      if (canCurl && h > 0.5 && (Math.abs(side0) < 4 || Math.sign(side0) !== side))
        cands.push({ ty, h, kind: 'curl' });
    }
  /* a chip needs a keeper well off his line, and the touch for it */
  if (!m.head && !m.pen && kd > 5.5 && D < 28 && D - kd > 2.5) {
    const ty = PH / 2 + rnd(-1.2, 1.2);
    if (chipFor(b, gx, ty, 1.3, k)) cands.push({ ty, h: 1.3, kind: 'chip' });
  }
  let best = null,
    bv = -9;
  for (const c of cands) {
    const sp = offOf(c.kind),
      inY = clamp((Math.min(PH / 2 + GW, c.ty + sp) - Math.max(PH / 2 - GW, c.ty - sp)) / (2 * sp), 0, 1),
      inH = clamp((BAR - Math.max(0, c.h - sp * 0.3)) / (sp * 0.6), 0, 1),
      S =
        c.kind === 'chip'
          ? chipFor(b, gx, c.ty, c.h, k)
          : strikeFor(
              b,
              gx,
              c.ty,
              c.h,
              vOf(c.kind),
              c.kind === 'curl' ? bend(c.ty) : 0,
              h0,
              !m.head && c.h < 0.5
            ),
      beat = clamp(0.5 + keeperMeet(k, S.F, c.kind).mg * 0.9, 0, 1),
      like =
        c.kind === 'chip'
          ? 0.35 + 0.5 * tec
          : c.kind === 'curl'
            ? has(m.p, 'finesse')
              ? 1.3
              : cutting(m)
                ? 1.2
                : 1
            : 1;
    const e = inY * inH * beat * like * (1 + rnd(-1, 1) * (0.15 + (1 - m.p.aw) * 0.35));
    if (e > bv) {
      bv = e;
      best = c;
    }
  }
  /* strike it: the better the finisher, the closer it ends up to where he meant */
  let kind = best.kind,
    v = vOf(kind),
    ty = best.ty + rnd(-1, 1) * offOf(kind),
    hT = Math.max(0.1, best.h + rnd(-1, 1) * spread * 0.3);
  if (kind === 'chip') hT = Math.max(0.5, hT);
  /* up close a poor finisher often hits it too near the keeper */
  if (!m.pen && kind !== 'chip' && D < PREF.keeper.atHimD && k.stun <= 0) {
    const u = R(),
      w = R(),
      close = clamp((PREF.keeper.atHimD - D) / 8, 0, 1);
    if (u < PREF.keeper.atHim * (1.15 - sho) * close * (has(m.p, 'poacher') ? 0.5 : 1)) {
      const run = gx - b.x,
        kl = Math.abs(k.x - b.x) > 0.5 ? b.y + ((k.y - b.y) * run) / (k.x - b.x) : k.y;
      ty += (clamp(kl, PH / 2 - GW, PH / 2 + GW) - ty) * (0.4 + 0.5 * w);
    }
  }
  let penOut = null,
    penKy = null;
  if (m.pen) {
    m.pen = false;
    const P = penPlan(m, k);
    kind = 'placed';
    v = P.v;
    ty = P.ty;
    hT = P.hT;
    penOut = P.out;
    penKy = P.ky;
  }
  /* a low one stays on the grass unless he got under it */
  const skid = !m.head && !penOut && best.h < 0.5 && hT < 0.75;
  let S = kind === 'chip' ? chipFor(b, gx, ty, hT, k) : null;
  /* no room to lift it properly: it comes out flatter than he wanted */
  if (kind === 'chip' && !S) S = strikeFor(b, gx, ty, hT, 13.5, 0, h0);
  if (!S) S = strikeFor(b, gx, ty, hT, v, kind === 'curl' ? bend(best.ty) : 0, h0, skid);
  if (skid) hT = S.F.h;
  const offY = Math.abs(ty - PH / 2) - GW,
    wood =
      !penOut && ((offY > -0.16 && offY < 0.12 && hT < BAR + 0.05) || (Math.abs(hT - BAR) < 0.1 && offY < 0)),
    K = penOut ? null : keeperMeet(k, S.F, kind);
  let out = 'miss',
    tip = false;
  if (penOut) {
    out = penOut;
    if (out !== 'miss') M.ont[ti]++;
    tip = out === 'save' && R() < 0.5;
  } else if (!wood && offY < 0 && hT < BAR) {
    M.ont[ti]++;
    const mg = (K.mg += rnd(-0.25, 0.25));
    if (mg < 0) {
      out = 'save';
      tip = mg > -0.45;
    } else out = 'goal';
  }
  if (wood && offY < 0 && hT < BAR) M.ont[ti]++;
  if (wood) {
    if (Math.abs(hT - BAR) >= 0.1) ty = PH / 2 + Math.sign(ty - PH / 2 || 1) * GW;
    else hT = BAR;
    S = strikeFor(b, gx, ty, hT, hyp(S.vx, S.vy), S.spin, h0, skid);
  }
  b.vx = S.vx;
  b.vy = S.vy;
  b.vh = S.vh;
  b.spin = S.spin;
  b.h = h0;
  const ast = M.pass && M.pass.m.ti === ti && M.pass.m !== m && M.t - M.pass.t < 15 ? M.pass.m : null;
  M.pass = null;
  b.owner = null;
  b.last = m;
  b.lastT = M.t;
  b.kid++;
  b.recv = null;
  forgetPass(b);
  /* where the keeper ends up: at the ball on a save, short of it when beaten, half-hearted when it's going wide */
  let kx = null,
    ky = penKy;
  if (K) {
    const dx = K.x - k.x,
      dy = clamp(K.y, PH / 2 - 3.8, PH / 2 + 3.8) - k.y,
      n = hyp(dx, dy) || 1,
      go = out === 'save' ? n - 0.5 : out === 'goal' ? n - 0.6 - Math.max(0, K.mg) : n * rnd(0.3, 0.7),
      f = clamp(go / n, 0, 1);
    kx = k.x + dx * f;
    ky = k.y + dy * f;
  }
  b.shot = {
    m,
    ti,
    ty,
    out,
    k,
    wood,
    kind,
    tip,
    ky,
    /* the keeper's plan: when he moves, when he gets there, and how far the ball has come by then */
    kx,
    go: K ? M.t + K.react : null,
    at: K ? M.t + K.t : null,
    sx: K ? K.x : null,
    D,
    spark: spk,
    fk: wasFk,
    pen: !!penOut,
    ast: penOut ? null : ast
  };
  emit('shot', { m, D, kind, out, wood, press });
  if (m.cutT != null && M.t - m.cutT < 4 && out !== 'miss') evid(m, 'inside', 0.5);
  if (D > 22 && out !== 'miss') evid(m, 'rocket', 0.6);
  if (kind === 'curl' && out === 'save') evid(m, 'finesse', 0.5);
  if (m.head) evid(m, 'aerial', 0.5);
  if (has(m.p, 'nervy') && D < 14 && out === 'miss' && !wood) evid(m, 'nervy', 1);
  m.kickT = M.t;
  /* he goes when the ball is nearly on him, not the moment it's struck: a long shot gives him time to set */
  if (Math.abs(ky - k.y) > 1.1 && k.stun <= 0) {
    k.diveIn = Math.max(0.001, (K ? K.t : Math.max(0, D - kd) / (v * 0.93)) - 0.45);
    k.diveDir = Math.sign(ky - k.y);
  }
  if (m.head) say(`${m.p.name} rises to meet it with a header!`);
  else
    say(
      pick(
        kind === 'chip'
          ? [`${m.p.name} tries to chip the keeper!`, `Cheeky! ${m.p.name} goes for the lob...`]
          : kind === 'curl'
            ? [`${m.p.name} tries to bend one in...`, `${m.p.name} curls it toward the far corner!`]
            : kind === 'placed'
              ? [`${m.p.name} side-foots it...`, `${m.p.name} picks a spot!`]
              : D > 22
                ? [
                    `${m.p.name} tries one from ${Math.round(D)} yards!`,
                    `${m.p.name} lets fly from distance!`
                  ]
                : [
                    vp([
                      `${m.p.name} shoots!`,
                      `${m.p.name} pulls the trigger!`,
                      `Chance for ${m.p.name}!`,
                      `${m.p.name} lines it up…`,
                      `Here's ${m.p.name}, with the goal in sight!`,
                      `${m.p.name} takes aim!`,
                      `He's got to shoot… and he does!`,
                      ...(D > 15 ? [`Room for ${m.p.name} on the edge, he lets go!`] : [])
                    ])
                  ]
      ),
      D > 22 && kind !== 'chip' ? '🚀' : false
    );
  m.head = false;
}
/* how dangerous a spot is: roughly the chance a move from here ends in a goal */
