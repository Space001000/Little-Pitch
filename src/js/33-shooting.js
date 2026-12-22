/* ---------- finishing: pick a spot, hit it as well as you can, and the keeper has to actually get there ---------- */
const GW = 3.66,
  BAR = 2.44;
/* the keeper's view: can he reach a ball heading for (ty,hT)? returns how far he falls short (negative = he gets there) */
function gkMargin(k, b, gx, ty, hT, v, kind) {
  const D = hyp(gx - b.x, PH / 2 - b.y),
    kd = Math.abs(k.x - gx),
    f = clamp((D - kd) / Math.max(D, 1), 0, 1);
  const yAt = b.y + (ty - b.y) * f,
    T = Math.max(0.05, (D - kd) / (v * 0.93)),
    react =
      0.33 -
      k.p.ref / 600 -
      (has(k.p, 'cat') ? 0.07 : 0) +
      (kind === 'curl' ? 0.16 : 0) +
      (k.stun > 0 ? 0.3 : 0);
  const ta = Math.max(0, T - react),
    reach = Math.min(
      0.7 + ta * (3.4 + (k.p.ref / 100) * 3.4),
      2.6 + (k.p.rch / 100) * 1.1 + (has(k.p, 'cat') ? 0.3 : 0)
    );
  const hAt = hT * f + 0.15 * (1 - f),
    dy = Math.abs(yAt - k.y),
    hard = hAt < 0.45 ? 0.25 : hAt > 1.85 ? 0.35 : 0;
  return dy + hard - reach;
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
      (m.fit < 45 ? 0.6 : 0)) *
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
    vOf = (kind, h) =>
      kind === 'head'
        ? rnd(12, 15)
        : kind === 'placed'
          ? 15 + sho * 8
          : kind === 'curl'
            ? 17 + sho * 9
            : kind === 'chip'
              ? 11
              : 22 + sho * 14;
  /* choose a spot: weigh the chance of hitting the target against the chance the keeper gets there. Poor finishers pick safer spots and misjudge it */
  const inset = 0.35 + (1 - sho) * 1.1,
    ks = Math.sign(k.y - b.y) || 1,
    cands = [];
  for (const side of [-1, 1])
    for (const h of [0.25, 1, 1.95]) {
      const ty = PH / 2 + side * (GW - inset),
        far = Math.sign(ty - k.y) !== ks;
      const kind = m.head
        ? 'head'
        : D < 15 && h < 1.5
          ? 'placed'
          : (m.fk &&
                D > 14 &&
                (has(m.p, 'finesse') || has(m.p, 'dead') || tecOf(m.p) + 0.5 * m.p.sho > 75)) ||
              (D > (has(m.p, 'finesse') || cutting(m) ? 13 : 16) &&
                far &&
                /* curled round the keeper with the inside of the strong foot: technique matters most */
                (has(m.p, 'finesse') || (footIn(m.p, m.y, m.ti) && tecOf(m.p) + 0.5 * m.p.sho > 72)))
            ? 'curl'
            : 'blast';
      cands.push({ ty, h, kind });
    }
  if (!m.head && kd > 4.5 && D < 26 && D > 7) cands.push({ ty: PH / 2 + rnd(-1, 1), h: 1.9, kind: 'chip' });
  let best = null,
    bv = -9;
  for (const c of cands) {
    const v = vOf(c.kind),
      sp = spread * (c.kind === 'chip' ? 0.8 : c.kind === 'placed' ? 0.75 : 1),
      inY = clamp((Math.min(PH / 2 + GW, c.ty + sp) - Math.max(PH / 2 - GW, c.ty - sp)) / (2 * sp), 0, 1),
      inH = clamp((BAR - Math.max(0, c.h - sp * 0.3)) / (sp * 0.6), 0, 1);
    const mg = c.kind === 'chip' ? (kd - 4.5) * 0.6 - 0.3 : gkMargin(k, b, gx, c.ty, c.h, v, c.kind),
      beat = clamp(0.5 + mg * 0.9, 0, 1);
    const e = inY * inH * beat * (1 + rnd(-1, 1) * (0.15 + (1 - m.p.aw) * 0.35));
    if (e > bv) {
      bv = e;
      best = c;
    }
  }
  /* strike it: the better the finisher, the closer it ends up to where he meant */
  let kind = best.kind,
    v = vOf(kind),
    ty = best.ty + rnd(-1, 1) * spread * (kind === 'placed' ? 0.75 : kind === 'chip' ? 0.8 : 1),
    hT = Math.max(0.1, best.h + rnd(-1, 1) * spread * 0.3);
  if (kind === 'chip') hT = Math.max(1.2, hT);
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
  const offY = Math.abs(ty - PH / 2) - GW,
    wood =
      !penOut && ((offY > -0.16 && offY < 0.12 && hT < BAR + 0.05) || (Math.abs(hT - BAR) < 0.1 && offY < 0));
  let out = 'miss',
    tip = false;
  if (penOut) {
    out = penOut;
    if (out !== 'miss') M.ont[ti]++;
    tip = out === 'save' && R() < 0.5;
  } else if (!wood && offY < 0 && hT < BAR) {
    M.ont[ti]++;
    const mg =
      kind === 'chip'
        ? (kd - 4.5) * 0.6 - 0.3 + rnd(-0.5, 0.5)
        : gkMargin(k, b, gx, ty, hT, v, kind) + rnd(-0.25, 0.25);
    if (mg < 0) {
      out = 'save';
      tip = mg > -0.45;
    } else out = 'goal';
  }
  if (wood && offY < 0 && hT < BAR) M.ont[ti]++;
  if (wood && Math.abs(hT - BAR) >= 0.1) ty = PH / 2 + Math.sign(ty - PH / 2 || 1) * GW;
  else if (wood) hT = BAR;
  /* a curler starts outside the far post and bends back in, towards the side he struck it from */
  let spin = kind === 'curl' ? -(b.y < PH / 2 ? 1 : -1) * dir(ti) * rnd(6, 8.5) : 0;
  const h0 = m.head ? 1.9 : 0.15,
    tx = gx + dir(ti) * 0.5,
    t = Math.max(0.15, (D / v) * 1.08);
  let vh = Math.max(m.head ? -3 : 0, (hT - h0 + 4.9 * t * t) / t);
  if (kind === 'chip') {
    const tk = Math.max(0.2, (D - kd) / v);
    vh = Math.max(vh, (3.2 - h0 + 4.9 * tk * tk) / tk);
  }
  launch(b, b.x, b.y, tx, ty, v, vh, spin);
  b.h = h0;
  const ast = M.pass && M.pass.m.ti === ti && M.pass.m !== m && M.t - M.pass.t < 15 ? M.pass.m : null;
  M.pass = null;
  b.owner = null;
  b.last = m;
  b.lastT = M.t;
  b.kid++;
  b.recv = null;
  forgetPass(b);
  /* where the keeper ends up: all the way on a save, short of it when beaten */
  const gy = PH / 2 + clamp(ty - PH / 2, -3.6, 3.6),
    reachF = out === 'save' ? 1 : out === 'goal' ? rnd(0.45, 0.85) : rnd(0.2, 0.6),
    ky = penKy ?? k.y + (gy - k.y) * reachF;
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
    k.diveIn = Math.max(0.001, Math.max(0, D - Math.abs(k.x - gx)) / (v * 0.93) - 0.45);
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
