const threat = (x, y, ti) => {
  const D = hyp(oppGX(ti) - x, PH / 2 - y);
  return 0.55 * Math.pow(clamp(1 - D / 80, 0, 1), 2.6) * (1 - 0.45 * Math.min(1, Math.abs(y - PH / 2) / 30));
};
const fx = (x, ti) => (ti ? PW - x : x);
/* value of having the ball at a spot, and the cost of losing it there */
const val = (x, y, ti) => 0.03 + 0.2 * clamp(fx(x, ti) / PW, 0, 1) + threat(x, y, ti) + wingV(x, y, ti);
const loss = (x, y, ti) => 0.02 + threat(x, y, 1 - ti);
const runSpd = p => 4 + (p.pac / 100) * 4.8;
/* a ball into space is weighted for the runner: it should arrive about when he does, at a speed he can take */
const weighted = (dist, tRun) => {
  const t = Math.max(tRun, 0.6);
  return clamp(dist / t - (GF * t) / 2, 1.5, 6);
};
const offsidePos = (t, ti, bx) => {
  const px = fx(t.x, ti);
  return px > PW / 2 && px > lastLine(ti) + 0.3 && px > fx(bx, ti);
};
/* a passer's estimate of whether a ball gets through. Poor passers and low awareness are optimistic. */
function passOdds(m, tx, ty, v0, va, recv, lofted) {
  const b = M.ball,
    D = hyp(tx - b.x, ty - b.y),
    T = D / Math.max(1, (v0 + va) / 2),
    opt = (has(m.p, 'play') ? 0.4 : 1) * (1 - m.p.aw) * 0.3 + (1 - pasOf(m) / 100) * 0.35;
  const tr = recv ? hyp(recv.x - tx, recv.y - ty) / runSpd(recv.p) + 0.15 : 0;
  let ok = 1;
  for (const o of M.ms) {
    if (o.ti === m.ti) continue;
    const os = runSpd(o.p) * (lofted ? 0.92 : 1.05);
    let mg = 9;
    for (const f of lofted ? [1] : [0.15, 0.3, 0.5, 0.7, 1]) {
      const px = b.x + (tx - b.x) * f,
        py = b.y + (ty - b.y) * f,
        to = (lofted ? 0.3 : 0.18) + Math.max(0, hyp(o.x - px, o.y - py) - (lofted ? 1 : 1.3)) / os,
        tb = f < 1 ? T * f : Math.max(T, tr);
      mg = Math.min(mg, to - tb);
    }
    ok *= 1 - clamp(0.5 - (mg + opt) * 1.15, 0, 0.9);
  }
  return ok * (lofted ? 0.58 + m.p.pas / 400 : 0.93 + m.p.pas / 1500);
}
/* what happens after the pass: can an opponent close the receiver down before he can play it?
   He only counts opponents he has noticed: aware players see the striker lurking, ball-watchers often don't */
function afterRisk(m, tx, ty, T) {
  let worst = null,
    wm = 9;
  for (const o of M.ms) {
    if (o.ti === m.ti || o.stun > 0) continue;
    const mg = Math.max(0, hyp(o.x - tx, o.y - ty) - 1.5) / (runSpd(o.p) * 0.9) - (T + 0.6);
    if (mg < wm) {
      wm = mg;
      worst = o;
    }
  }
  if (!worst || wm > 0.8) return 0;
  const near = hyp(worst.x - m.x, worst.y - m.y) < 9;
  if (!near && R() > 0.55 + 0.45 * m.p.aw - (has(m.p, 'watch') ? 0.25 : 0)) return 0;
  return clamp(0.4 - wm * 0.5, 0, 1);
}
/* where a clearance goes: upfield and out towards the touchline */
function clearTarget(m) {
  const b = M.ball,
    side = b.y < PH / 2 ? -1 : 1;
  return [clamp(b.x + dir(m.ti) * rnd(25, 45), 2, PW - 2), clamp(PH / 2 + side * rnd(14, 40), -6, PH + 6)];
}
/* a loose ball, cross or interception near our own goal is often hit first time, not controlled */
function firstTimeClear(m) {
  const b = M.ball,
    opp = nearOpp(m),
    pr = opp ? d2(opp, m) : 9;
  if (m.gk || fx(m.x, m.ti) > 28) return false;
  /* a low cross cut out near the goal line is often only turned behind */
  const stretch = b.cross && b.h <= 0.9 && fx(m.x, m.ti) < 12 && R() < 0.3;
  if (!stretch && b.h < 0.6 && pr > 4) return false;
  /* a high cross is headed away, not brought down */
  const hiCross = b.cross && b.h > 0.9;
  if (
    !hiCross &&
    !stretch &&
    R() >
      0.25 +
        0.45 * (1 - m.p.ps.cmp) +
        (b.h > 0.9 ? 0.25 : 0) -
        (M.teams[m.ti].tactic.style === 'short' ? 0.15 : 0)
  )
    return false;
  /* a contested header under a cross often just glances off behind: corner */
  if (stretch || (b.h > 0.6 && R() < (pr < 3.5 ? 0.45 : b.cross ? (fx(m.x, m.ti) < 14 ? 0.35 : 0.15) : 0))) {
    emit('decide', { m, ch: { k: 'pass', kind: 'clear' } });
    emit('behind', { m });
    const gy = b.y < PH / 2 ? -1 : 1;
    b.owner = null;
    b.last = m;
    b.lastT = M.t;
    b.kid++;
    b.recv = null;
    b.cross = false;
    b.vx = -dir(m.ti) * rnd(9, 14);
    b.vy = gy * rnd(2, 6);
    b.vh = rnd(2, 4);
    if (chat() || R() < 0.4)
      say(pick([`${m.p.name} heads it behind.`, `Glanced away for a corner by ${m.p.name}.`]));
    return true;
  }
  if (b.h > 0.9 && headToMate(m, pr)) return true;
  const [tx, ty] = clearTarget(m);
  emit('decide', { m, ch: { k: 'pass', kind: 'clear' } });
  b.owner = m;
  kick(m, tx, ty, null, 'clear');
  if (b.h > 0.9) b.vh = Math.max(b.vh, 6);
  if (chat() || R() < 0.3)
    say(
      pick(
        b.h > 0.6
          ? [`${m.p.name} heads it clear.`, `Cleared by ${m.p.name}!`]
          : [`${m.p.name} hoofs it away first time.`, `${m.p.name} clears his lines.`]
      )
    );
  return true;
}
/* ---------- players as people: what they notice, what they tend to do, and choosing among what looks sensible ---------- */
/* a team-mate he can see: in front of him almost always, behind him only if he has had a look around */
/* habits: what this player tends to do in this spot, from his role, traits, personality and the plan */
/* form: a player in form tries the ambitious thing, one out of form plays it safe */
function formBias(m, o) {
  const fm = (m.p.form || 0) * (1.2 - m.p.ps.cnf) + moodOf(m);
  if (o.k === 'shoot' || o.k === 'drib' || o.kind === 'through' || o.kind === 'cross')
    o.v += fm * PREF.form.bold;
  else if (o.kind === 'pass') o.v -= fm * PREF.form.safe;
}
function habit(m, o, D, press) {
  const p = m.p,
    ps = p.ps,
    st = M.teams[m.ti].tactic.style;
  formBias(m, o);
  if (o.k === 'shoot')
    return (
      (ps.ego - 0.5) * PREF.shoot.ego +
      /* just cut inside with room in front of him: that's what he came inside for */
      (cutting(m) && D < 27
        ? shotRoom(m) *
          (PREF.shoot.cutIn + (PREF.shoot.cutInSho * (p.sho + tecOf(p))) / 200) *
          (footIn(p, M.ball.y, m.ti) ? 1 : PREF.shoot.cutInWeak)
        : 0) +
      (has(p, 'rocket') && D > 20 ? PREF.shoot.rocket : 0) +
      (D < 14 ? PREF.shoot.close : 0) +
      (st === 'shoot' ? PREF.shoot.style : 0)
    );
  if (o.k === 'drib') {
    let h = (has(p, 'show') ? PREF.drib.show : 0) + (ps.ego - 0.5) * PREF.drib.ego;
    /* time and space: with nobody near him and grass ahead, a player runs at them rather than releasing it straight away */
    if (press > 6 && o.Lf >= 7 && Math.cos(o.a) * dir(m.ti) > 0.3)
      h +=
        PREF.drib.space +
        (PREF.drib.spaceDrb * p.drb) / 100 +
        PREF.drib.spaceCnf * ps.cnf +
        (m.sl[2] === 'DF' ? PREF.drib.spaceDef : 0);
    /* stepping forward with the ball in his own half when there is grass ahead: composed, ambitious players do */
    if (m.sl[2] !== 'FW' && fx(M.ball.x, m.ti) < PW * 0.55 && fx(o.px, m.ti) > fx(M.ball.x, m.ti) + 2) {
      let ahead = 99;
      for (const q of M.ms)
        if (q.ti !== m.ti && fx(q.x, m.ti) > fx(M.ball.x, m.ti))
          ahead = Math.min(ahead, hyp(q.x - M.ball.x, q.y - M.ball.y));
      if (ahead > 7)
        h +=
          PREF.drib.step +
          PREF.drib.stepCmp * ps.cmp +
          PREF.drib.stepEgo * ps.ego +
          (m.sl[2] === 'DF' && wideSlot(m) ? PREF.drib.stepWideBack : 0);
      else if (press < 2.5) h -= (1 - ps.cmp) * PREF.drib.stepNervy;
    }
    /* a wide man with grass ahead runs down the line (a crosser more so); an inside forward cuts in */
    const b = M.ball;
    if (wideSlot(m) && Math.abs(b.y - PH / 2) > 16 && fx(b.x, m.ti) < PW - 12) {
      if (!o.cut && fx(o.px, m.ti) > fx(b.x, m.ti) + 1)
        h +=
          PREF.drib.line +
          (has(p, 'crosser') ? PREF.drib.lineCrosser : 0) +
          (st === 'wing' ? PREF.drib.lineWing : 0) -
          (has(p, 'inside') ? PREF.drib.lineInside : 0) -
          (m.sl[2] !== 'DF' && footIn(p, b.y, m.ti) ? PREF.drib.lineFootIn : 0);
      if (o.cut && has(p, 'inside') && !cutting(m)) h += PREF.drib.cutInside;
      if (o.cut && !cutting(m) && m.sl[2] !== 'DF' && footIn(p, b.y, m.ti))
        h += PREF.drib.cutFoot + (PREF.drib.cutFootSho * p.sho) / 100 + PREF.drib.cutFootEgo * ps.ego;
    }
    return h;
  }
  if (o.kind === 'clear') return press < 2 ? (1 - ps.cmp) * PREF.clear.panic : 0;
  if (o.kind === 'cross') {
    /* a wide man near the byline crosses out of habit; crossers even more, inside forwards less */
    const b = M.ball,
      deep = clamp((fx(b.x, m.ti) - PW * 0.72) / (PW * 0.22), 0, 1);
    return (
      deep * PREF.cross.deep +
      (st === 'wing' ? PREF.cross.wing : 0) +
      (has(p, 'crosser') ? PREF.cross.crosser : 0) -
      (has(p, 'inside') ? PREF.cross.inside : 0)
    );
  }
  if (o.kind === 'cutback') return PREF.cutback;
  /* he was set up for this: lay it off first time to the man the passer had in mind */
  if (o.t && m.lay && m.lay.t > M.t && o.t === m.lay.to) return PREF.layoff.base + PREF.layoff.aw * p.aw;
  if (o.line)
    return (
      PREF.downLine.base +
      (st === 'wing' ? PREF.downLine.wing : 0) +
      (has(p, 'play') ? PREF.downLine.play : 0)
    );
  /* switching play: the ball side is crowded and a team-mate on the far side is free */
  if (
    o.t &&
    (o.kind === 'long' || o.kind === 'driven' || o.kind === 'pass') &&
    Math.abs(o.ty - M.ball.y) > 24
  ) {
    let crowd = 0;
    for (const q of M.ms) if (q.ti !== m.ti && hyp(q.x - M.ball.x, q.y - M.ball.y) < 13) crowd++;
    if (crowd >= 3 && openAt(o.t.x, o.t.y, m.ti) > 6)
      return PREF.switchPlay.base + PREF.switchPlay.aw * p.aw + (p.pas - 50) / PREF.switchPlay.pasDiv;
  }
  /* looking for the man out wide in the opponent's half: some teams always do, wing teams most */
  if (
    (o.kind === 'pass' || o.kind === 'driven') &&
    o.t &&
    wideSlot(o.t) &&
    Math.abs(o.ty - PH / 2) > 18 &&
    fx(o.tx, m.ti) > PW * 0.45
  )
    return st === 'wing' ? PREF.wideMan.wing : PREF.wideMan.other;
  if (o.kind === 'through' || (o.kind === 'long' && o.t && o.t.run > 0))
    return has(p, 'play') ? PREF.throughPlay : 0;
  return 0;
}
/* pick among the options as he sees them: usually a good one, not always the best.
   Aware players who know the plan well pick more sharply; pressure and nerves blur it */
/* scale an option's value by a preference: k > 1 always makes it more attractive, k < 1 less,
   whether the value is above or below zero (a plain multiply would flip that for bad options) */
const tilt = (v, k) => (v >= 0 ? v * k : v / k);
function choose(m, opts, f, press) {
  const temp =
    PREF.choose.base -
    PREF.choose.conf * (m.cf || 0) +
    PREF.choose.aw * (1 - m.p.aw) +
    PREF.choose.fam * (1 - f) +
    (press < 2 ? PREF.choose.nerves * (1 - m.p.ps.cmp) : 0) +
    (M.wob && M.wob[m.ti] > M.t ? PREF.choose.wobble : 0) +
    Math.max(0, -((m.p.form || 0) + moodOf(m))) * PREF.choose.form;
  let top = opts[0];
  for (const o of opts) if (o.v > top.v) top = o;
  let tot = 0;
  for (const o of opts) tot += o.w = Math.exp((o.v - top.v) / temp);
  let r = R() * tot;
  for (const o of opts) if ((r -= o.w) <= 0) return [o, o === top];
  return [top, true];
}
/* the quick choices outside open play (headers to a team-mate, throw-ins) go through the same chooser:
   only team-mates he has noticed, aimed where he pictures them, with his instructions, his form and the
   soft choice. Each option: { t (team-mate or null), v (worth, before PREF.side.scale), k, kind, ... } */
function sideChoose(m, opts, press) {
  const vis = opts.filter(o => !o.t || knows(m, o.t));
  if (vis.length) opts = vis;
  const T = M.teams[m.ti],
    f = T.fam[T.tactic.style] / 100;
  for (const o of opts) {
    o.v *= PREF.side.scale;
    if (insOf(m)) o.v += insBias(m, o, 99);
    formBias(m, o);
  }
  return choose(m, opts, f, press)[0];
}
/* where he aims for a team-mate: where he pictures him, a moment ahead */
function aimAt(m, t, lead) {
  const s = seenAs(m, t);
  return [s.x + s.vx * lead, s.y + s.vy * lead];
}
function decide(m) {
  /* he looks up before he chooses: what's in front of him goes into his picture */
  if (!m.gk && !M.gkTake) lookUp(m, false);
  const T = M.teams[m.ti],
    st = T.tactic.style,
    f = T.fam[st] / 100,
    ti = m.ti,
    dr = dir(ti),
    gx = oppGX(ti),
    b = M.ball,
    D = hyp(gx - b.x, PH / 2 - b.y),
    opp = nearOpp(m),
    press = opp ? d2(opp, m) : 9,
    ment = T.tactic.ment - 1,
    cnt = onCounter(ti) ? 1 : 0;
  /* unfamiliar plan or poor passer = fuzzier judgement, but never random */
  const nz =
      (0.05 + 0.13 * (1 - f) + (1 - m.p.pas / 100) * 0.12) * (1 - 0.3 * (M.lead[ti] || 0)) +
      (M.wob && M.wob[ti] > M.t ? 0.08 : 0) +
      (1 - m.p.ps.cmp) * (press < 2 ? 0.08 : 0),
    noise = () => 1 + rnd(-1, 1) * nz * 0.5,
    here = loss(b.x, b.y, ti);
  /* what every option builder below works from */
  const c = { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here };
  if (m.head && D < 16) {
    shoot(m);
    return;
  }
  m.head = false;
  sparkCheck(m, D, press);
  if (m.skill && !m.skill.done) return;
  const opts = [];
  shotOption(m, c, opts);
  passOptions(m, c, opts);
  throughOptions(m, c, opts);
  lineOptions(m, c, opts);
  crossOptions(m, opts, here, noise);
  if (!m.gk && !M.deadBall) carryOptions(m, opts, here, noise, opp, f, st, cnt, ment);
  clearOption(m, c, opts);
  if (!opts.length) {
    m.cd = 0.3;
    return;
  }
  /* goal kicks: long or short is the plan's call (style, and how high they press); the keeper picks the target */
  if (M.gkTake) {
    const hi = M.ms.filter(o => o.ti !== ti && !o.gk && Math.abs(o.x - ownGX(ti)) < 32).length,
      G0 = PREF.goalKick,
      base = { short: G0.short, wing: G0.wing, direct: G0.direct, shoot: G0.shoot }[st] ?? G0.other,
      pl = clamp(G0.other + (base - G0.other) * (0.4 + 0.6 * f) + (hi >= 4 ? G0.pressed : 0), 0.05, 0.9),
      long = R() < pl,
      keep = opts.filter(o => (o.kind === 'long') === long);
    if (keep.length) opts.splice(0, opts.length, ...keep);
  }
  /* he only considers team-mates he has noticed */
  if (!m.gk && !M.gkTake) {
    const vis = opts.filter(
      o =>
        !o.t || o.area || sparkOn(m, 'pass') || (m.lay && m.lay.t > M.t && o.t === m.lay.to) || knows(m, o.t)
    );
    if (vis.length) opts.splice(0, opts.length, ...vis);
  }
  /* the manager's instructions for him, before dribbles are narrowed down, so Cut inside can keep the cut in the running */
  if (insOf(m)) for (const o of opts) o.v += insBias(m, o, D);
  /* dribbling is one idea, not seven: only his two best directions stay in the running */
  {
    const dr = opts.filter(o => o.k === 'drib').sort((a, c) => c.v - a.v);
    for (const o of dr.slice(2)) opts.splice(opts.indexOf(o), 1);
  }
  for (const o of opts) o.v += habit(m, o, D, press);
  sparkBias(m, c, opts);
  /* first time: the move was planned, and if the ball is on he plays it without a second thought */
  let first = null;
  if (m.lay && m.lay.t > M.t && M.t - (m.rcvT || -9) < 0.45) {
    for (const o of opts)
      if (o.t === m.lay.to && o.k === 'pass' && (o.succ ?? 0.6) > 0.45 && (!first || o.v > first.v))
        first = o;
    if (first && R() > 0.4 + 0.5 * m.p.aw) first = null;
  }
  const [ch, top] = first
    ? [first, false]
    : choose(m, opts, m.spark && m.spark.t > M.t && m.spark.kind === 'pass' ? 1 : f, press);
  if (first && chat()) say(pick([`${m.p.name} lays it off first time.`, `Neat one-touch from ${m.p.name}.`]));
  if (m.spark && m.spark.kind !== 'burst' && m.spark.t > M.t && (ch.k === 'shoot' || ch.k === 'pass')) {
    if (m.spark.kind === 'pass' && ch.k === 'pass') m.sparkKick = true;
    if (m.spark.kind === 'shot' && ch.k === 'shoot') m.sparkKick = true;
    m.spark.t = M.t;
    if (m.sparkKick && chat())
      say(ch.k === 'shoot' ? `${m.p.name} fancies this...` : `What vision from ${m.p.name}!`, '✨');
  }
  emit('decide', { m, ch, top });
  insNotice(m, ch, D);
  if (ch.k === 'shoot') {
    shoot(m);
    return;
  }
  if (ch.k === 'drib') {
    if (ch.cut) {
      m.cutN = cutting(m) ? (m.cutN || 1) + 1 : 1;
      m.cutT = M.t;
    }
    startCarry(m, ch);
    /* the shooting moment lasts as long as the move, and a little after */
    if (ch.cut) m.cutEnd = m.carry.t + 1.5;
    if (ch.across && chat()) say(`${m.p.name} shifts it across his man...`);
    return;
  }
  m.carry = null;
  /* the move he had in mind: the receiver knows where the next ball goes, the passer goes for the return */
  if (ch.lay && ch.t) {
    ch.t.lay = { to: ch.lay, t: M.t + 3 };
    if (ch.lay === m) {
      m.run = 2.4;
      m.rx = clamp(m.x + dir(ti) * 10, 2, PW - 2);
      m.ry = clamp(m.y + (m.y - ch.ty) * 0.2, 3, PH - 3);
    } else if (!(ch.lay.run > 0) && !offsidePos(ch.lay, ti, b.x)) {
      /* the third man goes as the ball is played, so he is free when the lay-off comes */
      const L2 = ch.lay;
      L2.run = 2.2;
      L2.rx = clamp(L2.x + dir(ti) * 9, 2, PW - 2);
      L2.ry = clamp(L2.y + (PH / 2 - L2.y) * 0.15, 3, PH - 3);
    }
  }
  m.lay = null;
  kick(m, ch.tx, ch.ty, ch.t, ch.kind, ch.va);
  m.kickT = M.t;
  if (ch.kind === 'clear') {
    if (chat() || R() < 0.3)
      say(
        pick([
          `${m.p.name} hacks it clear.`,
          `${m.p.name} just boots it away.`,
          `Big clearance from ${m.p.name}.`
        ])
      );
    return;
  }
  passTalk(m, ch);
}

/* the commentator on a pass in open play */
function passTalk(m, ch) {
  if (chat()) {
    if (ch.kind === 'cutback') say(`${m.p.name} pulls it back for ${ch.t.p.name}!`);
    else if (ch.kind === 'cross')
      say(
        ch.area && R() < 0.5
          ? `${m.p.name} swings it into the box!`
          : `${m.p.name} whips in a cross${R() < 0.5 ? ` toward ${ch.t.p.name}` : ''}`
      );
    else if (ch.kind === 'through' || (ch.kind === 'long' && ch.t.run > 0))
      say(`${m.p.name} slides ${ch.t.p.name} through!`);
    else if (ch.kind === 'long' && R() < 0.3) say(`${m.p.name} sends ${ch.t.p.name} through!`);
    else if (R() < 0.12)
      say(
        vp([
          `${m.p.name} finds ${ch.t.p.name}.`,
          `Lovely ball from ${m.p.name}.`,
          `${m.p.name} picks out ${ch.t.p.name}.`,
          `Quick feet, quick pass.`,
          ...(Math.abs(ch.t.y - PH / 2) > PH * 0.3 ? [`${m.p.name} spreads it wide to ${ch.t.p.name}.`] : []),
          ...(Math.abs(ch.t.y - m.y) > PH * 0.45 ? [`${m.p.name} switches the play.`] : [])
        ])
      );
  }
}
function shotOption(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  if (!m.gk && D < 38) {
    const ang = Math.abs(PH / 2 - b.y) / Math.max(D, 1);
    const pg =
      Math.min(0.8, 0.95 * Math.exp(-D / 12)) *
      (0.55 + m.p.sho / 200) *
      (1 - Math.min(0.7, ang * 0.6)) *
      (press < 2 ? 0.75 : 1);
    /* only the keeper to beat: a good dribbler fancies going round him, anyone else gets his shot away */
    const k = M.gks[1 - ti],
      alone =
        D < 20 &&
        k.stun <= 0 &&
        d2(k, m) < 8 &&
        !M.ms.some(o => o.ti !== ti && !o.gk && segDist(o.x, o.y, m.x, m.y, gx, PH / 2) < 2),
      hurry = alone ? 1 + PREF.keeper.shootOut * clamp(0.6 - roundsKeeper(m.p, k.p), 0, 0.5) : 1;
    opts.push({
      k: 'shoot',
      v:
        pg *
        hurry *
        PREF.shotValue.scale *
        (D < 17
          ? PREF.shotValue.close
          : D > 24
            ? has(m.p, 'rocket')
              ? PREF.shotValue.farRocket
              : PREF.shotValue.far
            : 1) *
        (has(m.p, 'rocket') && D > 20 ? PREF.shotValue.rocket : 1) *
        (PREF.shotValue.egoBase + PREF.shotValue.egoAdd * m.p.ps.ego) *
        (st === 'shoot' ? 1 + PREF.shotValue.style * f : 1) *
        (1 + ment * PREF.shotValue.ment) *
        noise()
    });
  }
}

function passOptions(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  /* good passers ping it in firmly, harder to cut out; poor ones play it soft */
  const firm = 3 + (pasOf(m) / 100) * 8;
  for (const t of M.ms) {
    if (t.ti !== ti || t === m || t.stun > 0) continue;
    /* he aims where he pictures the man; the real man still has to get there */
    const s = seenAs(m, t),
      lead = (st === 'direct' ? 0.4 * f : 0) + 0.25,
      tx = clamp(s.x + s.vx * lead, 1, PW - 1),
      ty = clamp(s.y + s.vy * lead, 1, PH - 1),
      dist = hyp(tx - b.x, ty - b.y);
    if (dist < 4 || dist > (m.gk ? 60 : 48)) continue;
    let lane = 9;
    for (const o of M.ms) if (o.ti !== ti) lane = Math.min(lane, segDist(o.x, o.y, b.x, b.y, tx, ty));
    /* keepers punt it high once it is far; outfield players only loft it when the ground is blocked */
    const kind = dist <= 24 ? 'pass' : lane > 3.5 && !(m.gk && dist > 32) ? 'driven' : 'long',
      lofted = kind === 'long',
      va = kind === 'driven' ? firm + 2 : firm;
    const v0 = lofted ? dist * 0.9 : groundV(dist, va);
    let succ = passOdds(m, tx, ty, v0, va, s, lofted);
    /* only aware players reliably spot a team-mate standing offside */
    if (offsidePos(s, ti, b.x)) succ *= R() < m.p.aw ? 0.05 : 0.7;
    /* a long ball that fails is lost where it comes down, not at the passer's feet */
    const fail = lofted ? loss(tx, ty, ti) + (m.gk ? 0.03 : 0.4) * here + (m.gk ? 0 : 0.008) : here;
    let v = succ * val(tx, ty, ti) - (1 - succ) * fail;
    let lay = null;
    if (!m.gk && kind !== 'long') {
      const [g, who] = passVision(m, t, tx, ty);
      v += succ * g;
      lay = who;
    }
    if (!lofted && !m.gk && fx(tx, ti) < PW * 0.45)
      v -= afterRisk(m, tx, ty, dist / Math.max(1, (v0 + va) / 2)) * succ * (0.6 * loss(tx, ty, ti) + 0.01);
    const prog = (tx - b.x) * dr;
    if (st === 'short')
      v = tilt(v, dist < 18 ? 1 + PREF.pass.shortClose * f : dist > 28 ? 1 - PREF.pass.shortLong * f : 1);
    if (st === 'direct' && prog > 12) v = tilt(v, 1 + PREF.pass.direct * f);
    if (cnt) v = tilt(v, prog > 8 ? PREF.pass.counterFwd : prog < -3 ? PREF.pass.counterBack : 1);
    if (st === 'counter') {
      /* break fast; otherwise look for the out-ball up top */
      if (cnt && prog > 8) v = tilt(v, 1 + PREF.pass.counterBreak * f);
      else if (!cnt && t === outletOf(ti) && prog > 15) v = tilt(v, 1 + PREF.pass.counterOutlet * f);
    }
    const cut = kind !== 'long' && isCutback(b, ti, tx, ty);
    if (cut) v = tilt(v, PREF.pass.cutback);
    if (st === 'wing' && Math.abs(ty - PH / 2) > 18) v = tilt(v, 1 + PREF.pass.wing * f);
    if (t.gk && press > 2) v = tilt(v, PREF.pass.backToKeeper);
    if (m.gk && kind !== 'long') {
      let near = 9;
      for (const o of M.ms)
        if (o.ti !== ti)
          near = Math.min(near, hyp(o.x - tx, o.y - ty), segDist(o.x, o.y, b.x, b.y, tx, ty) + 1.5);
      if (near < 7) v = tilt(v, 0.15 + near / 10);
    }
    if (M.hands === m && kind === 'long')
      v = tilt(
        v,
        st === 'direct' || st === 'shoot'
          ? PREF.pass.keeperLongDirect
          : st === 'short'
            ? PREF.pass.keeperLongShort
            : st === 'counter'
              ? PREF.pass.keeperLongCounter
              : PREF.pass.keeperLongOther
      );
    opts.push({
      k: 'pass',
      v: tilt(v, PREF.pass.egoBase - PREF.pass.egoCut * m.p.ps.ego) * noise(),
      t,
      tx,
      ty,
      kind: cut ? 'cutback' : kind,
      va,
      succ,
      lay
    });
  }
}

function throughOptions(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  /* through ball: play it into the space a running team-mate is heading for, beyond the last defender */
  if (!m.gk)
    for (const t of M.ms) {
      if (t.ti !== ti || t === m || t.stun > 0) continue;
      const s = seenAs(m, t);
      if (s.run <= 0 || offsidePos(s, ti, b.x)) continue;
      const ll = lastLine(ti),
        px = clamp(Math.max(fx(s.x, ti), ll) + rnd(5, 11), 0, PW - 6),
        tx = ti ? PW - px : px,
        ty = clamp(s.ry + (s.ry - s.y) * 0.3, 3, PH - 3),
        dist = hyp(tx - b.x, ty - b.y);
      if (dist < 8 || dist > 45 || (tx - b.x) * dr < 4) continue;
      let lane = 9;
      for (const o of M.ms) if (o.ti !== ti) lane = Math.min(lane, segDist(o.x, o.y, b.x, b.y, tx, ty));
      const lofted = lane < 2.5 && dist > 18,
        va = weighted(dist, hyp(tx - s.x, ty - s.y) / runSpd(t.p)),
        v0 = lofted ? dist * 0.9 : groundV(dist, va),
        succ = passOdds(m, tx, ty, v0, va, s, lofted) * (lofted ? (press < 3 ? 0.62 : 0.78) : 1);
      /* a ball over the top that fails mostly just runs to the keeper: losing it high up costs little */
      const v = tilt(
        succ * val(tx, ty, ti) -
          (1 - succ) * (lofted ? loss(tx, ty, ti) + 0.5 * here + 0.012 : 0.5 * here + 0.5 * loss(tx, ty, ti)),
        (cnt ? PREF.through.counter : 1) *
          (st === 'direct'
            ? 1 + PREF.through.direct * f
            : st === 'counter' && cnt
              ? 1 + PREF.through.counterStyle * f
              : 1) *
          (1 + ment * PREF.through.ment)
      );
      opts.push({
        k: 'pass',
        kind: lofted ? 'long' : 'through',
        v: tilt(v, has(m.p, 'play') ? PREF.through.play : 1) * noise(),
        succ,
        t,
        tx,
        ty,
        va
      });
    }
}

function lineOptions(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  /* down the line: play it into the space ahead of a wide team-mate on this flank, for him to run onto */
  if (!m.gk && Math.abs(b.y - PH / 2) > 14)
    for (const t of M.ms) {
      if (t.ti !== ti || t === m || t.gk || t.stun > 0 || !wideSlot(t) || t.sl[2] === 'DF') continue;
      const s = seenAs(m, t);
      if (Math.sign(s.y - PH / 2) !== Math.sign(b.y - PH / 2) || Math.abs(s.y - PH / 2) < 16) continue;
      if (fx(s.x, ti) < fx(b.x, ti) - 8) continue;
      const px = clamp(Math.max(fx(s.x, ti), fx(b.x, ti)) + rnd(6, 14), 0, PW - 8),
        tx = ti ? PW - px : px,
        ty = clamp(s.y + Math.sign(s.y - PH / 2) * rnd(0, 3), 2.5, PH - 2.5),
        dist = hyp(tx - b.x, ty - b.y);
      if (dist < 9 || dist > 40 || offsidePos(t, ti, b.x)) continue;
      /* he gets there first only if no defender is closer to the spot, counting his pace */
      const tT = hyp(tx - s.x, ty - s.y) / runSpd(t.p);
      let oT = 9;
      for (const o of M.ms) if (o.ti !== ti) oT = Math.min(oT, hyp(tx - o.x, ty - o.y) / runSpd(o.p));
      if (oT < tT - 0.7) continue;
      let lane = 9;
      for (const o of M.ms) if (o.ti !== ti) lane = Math.min(lane, segDist(o.x, o.y, b.x, b.y, tx, ty));
      const lofted = lane < 2 && dist > 16,
        va = weighted(dist, hyp(tx - s.x, ty - s.y) / runSpd(t.p)),
        v0 = lofted ? dist * 0.9 : groundV(dist, va),
        succ = passOdds(m, tx, ty, v0, va, s, lofted) * clamp(0.55 + (oT - tT) * 0.3, 0.3, 1);
      const v = (succ * val(tx, ty, ti) - (1 - succ) * (0.5 * here + 0.5 * loss(tx, ty, ti))) * noise();
      opts.push({ k: 'pass', kind: lofted ? 'long' : 'through', line: true, t, tx, ty, va, v });
    }
}

function clearOption(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  /* clearance: under pressure near our own goal, just get rid of it, upfield and towards the touchline.
     Composed players and good passers would rather play out; tiki-taka sides try to as well */
  if (!m.gk && fx(b.x, ti) < 32 && press < 3.5) {
    const [tx, ty] = clearTarget(m);
    opts.push({
      k: 'pass',
      kind: 'clear',
      t: null,
      tx,
      ty,
      v:
        (PREF.clearValue.gain * val(tx, ty, ti) -
          PREF.clearValue.loss * loss(tx, ty, ti) -
          here * PREF.clearValue.here) *
          noise() -
        PREF.clearValue.calm * (m.p.ps.cmp + m.p.pas / 100 - 0.9) -
        (st === 'short' ? PREF.clearValue.short * f : 0) -
        (press > 2 ? PREF.clearValue.pressed : 0)
    });
  }
}

function sparkBias(m, c, opts) {
  const { T, st, f, ti, dr, gx, b, D, opp, press, ment, cnt, noise, here } = c;
  /* inspired: the burst wants to run, the passer sees the killer ball, the shooter wants a go */
  if (m.spark && m.spark.t > M.t) {
    const k = m.spark.kind;
    for (const o of opts) {
      if (
        k === 'burst' &&
        o.k === 'drib' &&
        o.Lf >= 6 &&
        Math.cos(Math.atan2(o.py - b.y, o.px - b.x)) * dr > 0.4
      )
        o.v += PREF.spark.burstRun;
      if (k === 'pass' && (o.kind === 'through' || o.line || (o.kind === 'long' && o.t && o.t.run > 0)))
        o.v += PREF.spark.passKiller;
      if (k === 'shot' && o.k === 'shoot') o.v += PREF.spark.shot;
      /* in full flight, or just past his man: go for goal, don't recycle it */
      if (k === 'burst' && o.k === 'shoot' && D < 24) o.v += PREF.spark.burstShot;
      if (k === 'burst' && o.k === 'pass' && o.kind === 'pass' && (o.tx - b.x) * dr < 3)
        o.v += PREF.spark.burstRecycle;
    }
  }
}
