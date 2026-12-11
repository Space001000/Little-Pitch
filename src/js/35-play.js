function goal(s) {
  M.score[s.ti]++;
  if (!s.og) s.m.p.goals++;
  {
    const k = s.k;
    if (k.dive > 0) {
      k.dive = 0;
      k.stun = 1.2;
    }
  }
  M.scorers.push({ ti: s.ti, name: s.og ? `${s.og.p.name} (og)` : s.m.p.name, c: clock() });
  M.ball.shot = null;
  {
    const b = M.ball;
    b.vx *= 0.6;
    b.vy *= 0.6;
  }
  M.net = true;
  M.recTail = 0.9;
  M.koTeam = 1 - s.ti;
  say(
    s.og
      ? `GOAL! Own goal, ${s.og.p.name} turns it into his own net!`
      : s.kind === 'tap'
        ? pick([
            `GOAL! ${s.m.p.name} bundles it over the line!`,
            `GOAL! ${s.m.p.name} is there to finish it!`
          ])
        : pick([
            `GOAL! ${s.m.p.name} finds the corner!`,
            `GOAL! ${s.m.p.name} buries it!`,
            `GOAL! What a finish from ${s.m.p.name}!`
          ]),
    true
  );
  M.banner = { t: 3.2, col: M.teams[s.ti].col, txt: 'GOAL!' };
  M.cele = { ti: s.ti, m: s.m, k: s.k, cx: s.ti ? 6 : PW - 6, cy: s.m.y < PH / 2 ? 6 : PH - 6 };
  M.cele.t = 0;
  M.cele.kind = s.m.p.cele;
  {
    const p = s.m.p,
      D = s.D || 20;
    p.hl = p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
    if (D > 22) {
      p.hl.bang++;
      evid(s.m, 'rocket', 2);
    }
    if (s.kind === 'head') {
      p.hl.head++;
      evid(s.m, 'aerial', 1.5);
    }
    if (D < 11) evid(s.m, 'poacher', 1);
    if (s.kind === 'curl') evid(s.m, 'finesse', 1);
    if (M.lastCross && M.t - M.lastCross.t < 4 && M.lastCross.m.ti === s.ti && M.lastCross.m !== s.m)
      evid(M.lastCross.m, 'crosser', 1.5);
    if (s.m.cutT != null && M.t - s.m.cutT < 4) evid(s.m, 'inside', 1.5);
    const cn = (CELE.find(c => c[0] === p.cele) || CELE[0])[1];
    M.celeSay = p.goals > 1 ? `${p.name} with his trademark ${cn}!` : `${p.name} celebrates with a ${cn}!`;
    const ct = 1 - s.ti,
      defs = M.ms.filter(q => q.ti === ct && !q.gk);
    for (const q of defs)
      if (has(q.p, 'watch') && d2(q, s.m) < 7) {
        evid(q, 'watch', 1);
        break;
      }
    const mo = defs.find(q => has(q.p, 'moan'));
    if (mo) {
      M.wob = M.wob || [0, 0];
      M.wob[ct] = M.t + 25;
      M.moanSay = `${mo.p.name} throws his arms up at his team-mates.`;
      evid(mo, 'moan', 1);
    }
  }
  s.k.stun = Math.max(s.k.stun, 3.5);
  M.pause = 5;
  M.after = startReplay;
}
function ballStep() {
  const b = M.ball,
    o = b.owner;
  if (o) {
    const dd = hyp(b.x - o.x, b.y - o.y),
      osp = hyp(o.vx, o.vy);
    b.last = o;
    if (o.gk || (osp < 1.3 && dd < 1.2)) {
      const fx = o.face || dir(o.ti);
      b.x = o.x + fx * 0.55;
      b.y = o.y + 0.05;
      b.vx = b.vy = 0;
      b.h = 0;
      b.vh = 0;
      b.spin = 0;
      return;
    }
    o.touch -= DT;
    if (dd < 0.75 && o.touch <= 0) {
      const ux = o.dtx - b.x,
        uy = o.dty - b.y,
        n = hyp(ux, uy) || 1,
        close = 1.3 - o.p.pas / 200 - o.p.pac / 300;
      const tv = osp + rnd(1.5, 3.5) * close * (has(o.p, 'show') ? 0.7 : 1);
      b.vx = (ux / n) * tv;
      b.vy = (uy / n) * tv;
      b.h = 0;
      b.vh = 0;
      b.spin = 0;
      o.touch = 0.28;
    } else if (dd > 4) {
      b.owner = null;
      b.lastT = M.t - 1;
      b.kid++;
    }
  }
  phys(b);
  const s = b.shot;
  if (s) {
    const k = s.k;
    if (b.h < 1.8)
      for (const m of M.ms) {
        if (m.ti === s.ti || m.gk || m.stun > 0 || m.kid === b.kid || d2(m, b) > 0.8) continue;
        m.kid = b.kid;
        if (R() < 0.3 + m.p.tac / 400) {
          b.shot = null;
          emit('block', { m });
          if (s.out !== 'miss') M.ont[s.ti]--;
          /* most blocks bounce back, some spin off wide and carry on */
          const on = R() < 0.4,
            a =
              Math.atan2(b.vy, b.vx) + (on ? (R() < 0.5 ? -1 : 1) * rnd(0.5, 1.1) : Math.PI + rnd(-1.2, 1.2)),
            v = hyp(b.vx, b.vy) * (on ? rnd(0.35, 0.6) : rnd(0.2, 0.4));
          b.vx = Math.cos(a) * v;
          b.vy = Math.sin(a) * v;
          b.vh = rnd(1, 4);
          b.spin = 0;
          b.last = m;
          b.lastT = M.t;
          b.kid++;
          say(pick([`Blocked by ${m.p.name}!`, `${m.p.name} throws a body in the way!`]));
          return;
        }
      }
    if (s.out === 'save' && (s.ti === 0 ? b.x >= k.x - 0.7 : b.x <= k.x + 0.7)) {
      b.shot = null;
      b.last = k;
      b.lastT = M.t;
      b.kid++;
      b.spin = 0;
      if (s.tip) {
        k.p.hl = k.p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
        k.p.hl.tip++;
        evid(k, 'cat', 1);
      }
      const pace = hyp(b.vx, b.vy),
        out = s.tip && R() < 0.6;
      if (out || s.tip || R() < 0.15 + clamp((pace - 16) / 40, 0, 0.3) + (k.p.gk < 50 ? 0.08 : 0)) {
        if (out) {
          /* round the post or over the bar: it carries on over the line */
          const sg = Math.sign(b.y - PH / 2) || (R() < 0.5 ? -1 : 1);
          b.vx *= rnd(0.35, 0.55);
          b.vy = sg * rnd(3, 6);
          b.h = 1;
          b.vh = rnd(2, 4);
        } else {
          b.vx = -b.vx * 0.3 + rnd(-2, 2);
          b.vy = (R() < 0.5 ? -1 : 1) * rnd(5, 9);
          b.h = 0.6;
          b.vh = 2.5;
        }
        if (k.dive > 0) {
          k.dive = 0;
          k.stun = 0.6;
        }
        say(
          s.tip
            ? pick([
                `Fingertips! ${k.p.name} tips it away!`,
                `What a save from ${k.p.name}!`,
                `${k.p.name} just gets a hand to it!`
              ])
            : `${k.p.name} parries it away!`,
          !!s.tip
        );
      } else {
        b.owner = k;
        k.cd = rnd(1.3, 2.5);
        M.hands = k;
        b.vx = b.vy = 0;
        if (k.dive > 0) {
          k.dive = 0;
          k.stun = 0.35;
        }
        say(
          pick([
            `Saved! ${k.p.name} holds on.`,
            `Big save from ${k.p.name}!`,
            `${k.p.name} gets down well to stop it.`
          ])
        );
      }
      return;
    }
    /* a shot that dies before the line is just a loose ball */
    if (b.x > 0 && b.x < PW && hyp(b.vx, b.vy) < 1) {
      if (s.out !== 'miss') M.ont[s.ti]--;
      b.shot = null;
      return;
    }
    if (b.x <= 0 || b.x >= PW) {
      /* what happens is decided where the ball actually crosses the line, not where it was meant to go */
      const offY = Math.abs(b.y - PH / 2) - GW,
        inGoal = offY < 0 && b.h < BAR,
        wood = (offY > -0.18 && offY < 0.12 && b.h < BAR + 0.05) || (offY < 0 && Math.abs(b.h - BAR) < 0.12);
      if (s.out === 'miss' && inGoal) M.ont[s.ti]++;
      if (s.out !== 'miss' && !inGoal) M.ont[s.ti]--;
      if (inGoal && !wood) {
        goal(s);
      } else if (wood) {
        b.shot = null;
        b.x = clamp(b.x, 0.3, PW - 0.3);
        b.vx = -b.vx * 0.45;
        b.vy += rnd(-4, 4);
        b.vh = Math.abs(b.vh) * 0.3;
        b.spin = 0;
        b.kid++;
        b.last = s.m;
        b.lastT = M.t;
        say(
          pick(
            b.h > 2.2
              ? [`Off the crossbar from ${s.m.p.name}!`, `${s.m.p.name} rattles the bar!`]
              : [`${s.m.p.name} hits the post!`, `Clang! Off the woodwork!`]
          ),
          true
        );
      } else {
        say(
          pick(
            b.h > 2.5
              ? [`Over the bar from ${s.m.p.name}.`, `${s.m.p.name} skies it.`]
              : [`${s.m.p.name} drags it wide.`, `Just wide! ${s.m.p.name} can't believe it.`]
          )
        );
        b.shot = null;
        if (b.x <= 0 || b.x >= PW) deadBall(() => goalKick(1 - s.ti), 1.8);
        else goalKick(1 - s.ti);
      }
    }
    return;
  }
  if (b.y < 0 || b.y > PH) deadBall(throwIn, 0.9);
  else if ((b.x < 0 || b.x > PW) && Math.abs(b.y - PH / 2) < GW && b.h < BAR && !M.dead) {
    const ti = b.x > PW ? 0 : 1,
      lm = b.last,
      m =
        lm && lm.ti === ti
          ? lm
          : M.ms.filter(q => q.ti === ti && !q.gk).sort((a, c) => d2(a, b) - d2(c, b))[0];
    goal({
      m,
      ti,
      k: M.gks[1 - ti],
      kind: 'tap',
      D: lm && lm.ti !== ti ? 15 : hyp(m.x - b.x, m.y - b.y),
      og: lm && lm.ti !== ti ? lm : null
    });
  } else if (b.x < 0 || b.x > PW) {
    const d = b.x < 0 ? 0 : 1,
      y = b.y;
    if (b.last && b.last.ti === d) deadBall(() => corner(1 - d, y), 1.1);
    else deadBall(() => goalKick(d), 1.2);
  }
}
function contests() {
  const b = M.ball,
    own = b.owner;
  if (own) {
    if (!own.gk && d2(own, b) > 0.8)
      for (const m of M.ms) {
        if (m.ti === own.ti || m.stun > 0 || m.tcd > 0 || d2(m, b) > 1) continue;
        m.tcd = 0.5;
        if (R() < 0.3 + m.p.tac / 250) {
          emit('tackle', { m, own, result: 'poke' });
          const a = R() * 6.3,
            v = rnd(3, 6);
          b.owner = null;
          b.kid++;
          b.last = m;
          b.lastT = M.t;
          b.vx = Math.cos(a) * v;
          b.vy = Math.sin(a) * v;
          b.vh = rnd(0, 2);
          if (chat() && R() < 0.5) say(`${m.p.name} pokes it away from ${own.p.name}.`);
          return;
        }
      }
    if (M.hands !== own)
      for (const m of M.ms) {
        if (m.ti === own.ti || m.tcd > 0 || m.stun > 0 || d2(m, own) > 1.9) continue;
        m.tcd = rnd(0.35, 0.8) * (1.4 - m.p.agg);
        emit('tackle', { m, own, result: 'try' });
        if (!m.gk && R() > 0.3 + 0.55 * m.p.agg) {
          emit('tackle', { m, own, result: 'jockey' });
          continue;
        }
        const p = clamp(
          0.34 +
            (has(m.p, 'wall') ? 0.15 : 0) -
            (has(own.p, 'wall') ? 0.08 : 0) +
            (m.p.tac - (own.p.pac + own.p.pas) / 2) / 150 +
            (own.fit < 45 ? 0.06 : 0) +
            (m.gk ? 0.25 : 0),
          0.15,
          0.8
        );
        if (R() < p) {
          evid(m, 'wall', 0.5);
          emit('tackle', { m, own, result: 'win' });
          own.stun = rnd(0.5, 0.9);
          own.vx *= 0.3;
          own.vy *= 0.3;
          if (R() < 0.5 || m.gk) {
            m.cx = null;
            b.owner = m;
            b.x = m.x;
            b.y = m.y;
            b.vx = b.vy = 0;
            m.cd = m.gk ? 0.9 : rnd(0.15, 0.35);
          } else {
            const a = R() * 6.3,
              v = rnd(3, 6);
            b.owner = null;
            b.kid++;
            b.last = m;
            b.lastT = M.t;
            b.vx = Math.cos(a) * v;
            b.vy = Math.sin(a) * v;
          }
          if (chat() && R() < 0.5)
            say(
              pick([
                `${m.p.name} wins it back.`,
                `Great tackle by ${m.p.name}!`,
                `${m.p.name} nicks it off ${own.p.name}.`,
                `${own.p.name} ends up on the floor.`
              ])
            );
        } else {
          evid(own, 'show', 0.5);
          emit('tackle', { m, own, result: 'miss' });
          m.stun = rnd(0.5, 1);
          m.vx *= 0.3;
          m.vy *= 0.3;
          own.cd = Math.min(own.cd, 0.2);
          if (chat() && R() < 0.3)
            say(
              pick([
                `${own.p.name} skips past ${m.p.name}!`,
                `${m.p.name} dives in and misses.`,
                `Nutmeg! ${own.p.name} leaves ${m.p.name} behind.`
              ])
            );
        }
        break;
      }
    return;
  }
  if (b.shot) return;
  const sp = hyp(b.vx, b.vy);
  const cs = M.ms
    .filter(
      m =>
        m.stun <= 0 &&
        d2(m, b) < (has(m.p, 'aerial') && b.h > 0.9 ? 1.5 : 1.15) &&
        b.h <
          ((b.cross && b.last && b.last.ti === m.ti) || m.gk ? 2.3 : 1.3) + (has(m.p, 'aerial') ? 0.35 : 0) &&
        !(m === b.last && M.t - b.lastT < 0.35) &&
        (m.kid !== b.kid || sp < 4)
    )
    .sort((a, c) => d2(a, b) - d2(c, b));
  for (const m of cs) {
    m.kid = b.kid;
    const mine = b.last && b.last.ti === m.ti;
    let p = mine ? 0.9 + m.p.pas / 1000 : 0.5 + m.p.tac / 250;
    p -= Math.max(0, sp - 15) / 40 + (b.h > 0.5 && !m.gk ? 0.15 : 0);
    if (m.gk && Math.abs(m.x - ownGX(m.ti)) < 16) p = 0.95;
    if (b.h > 0.9 && has(m.p, 'aerial')) p += 0.2;
    if (R() < p) {
      if (mine && b.off && b.offKid === b.kid && b.off.includes(m)) {
        offside(m);
        return;
      }
      if (!m.gk && sp > 6 && R() < (1 - m.p.pas / 100) * 0.22) {
        const a = Math.atan2(b.vy, b.vx) + rnd(-1, 1),
          v = rnd(3, 5);
        b.vx = Math.cos(a) * v;
        b.vy = Math.sin(a) * v;
        b.vh = 0;
        b.last = m;
        b.lastT = M.t;
        b.kid++;
        b.recv = null;
        emit('heavy', { m });
        if (chat() && R() < 0.4) say(`Heavy touch from ${m.p.name}.`);
        return;
      }
      if (mine && b.last && b.last !== m && b.recv === m) {
        if (m.run > 0 && fx(m.x, m.ti) > lastLine(m.ti) - 1) evid(m, 'speed', 0.7);
        const fwd = (m.x - b.last.x) * dir(m.ti);
        if (fwd > 12 && m.run > 0) evid(b.last, 'play', 0.6);
      }
      if (mine && b.h > 0.9 && has(m.p, 'aerial')) evid(m, 'aerial', 0.4);
      emit('receive', { m, mine });
      if (!mine && firstTimeClear(m)) return;
      const wasCross = (b.cross || b.cut) && mine;
      if (b.cross && mine && M.lastCross) evid(M.lastCross.m, 'crosser', 0.3);
      b.cut = false;
      m.cx = null;
      b.owner = m;
      b.recv = null;
      b.cross = false;
      b.spin = 0;
      m.cd = wasCross ? 0.02 : settle(m);
      m.head = wasCross && !m.gk && b.h > 0.9;
      m.touch = 0.2;
      /* first touch: cushion the ball, a better passer kills it deader */
      if (m.gk && !mine && inBox(m, m.ti)) {
        b.vx = b.vy = 0;
        b.h = 0;
        b.vh = 0;
        M.hands = m;
        m.cd = rnd(1.3, 2.5);
        emit('hands', { m });
      } else if (m.gk) {
        b.vx *= 0.15;
        b.vy *= 0.15;
        b.vh = 0;
        b.h = 0;
        m.cd = Math.max(0.25, m.cd);
      } else {
        const keep = 0.12 + (1 - m.p.pas / 100) * 0.3;
        b.vx *= keep;
        b.vy *= keep;
        b.vh = 0;
        b.h = Math.min(b.h, 0.3);
      }
      if (!mine && b.last && chat() && R() < 0.35) say(`${m.p.name} reads it and intercepts.`);
      b.last = m;
      return;
    } else if (sp > 7 && d2(m, b) < 0.8) {
      const a = Math.atan2(b.vy, b.vx) + rnd(-1, 1),
        v = sp * rnd(0.35, 0.6);
      b.vx = Math.cos(a) * v;
      b.vy = Math.sin(a) * v;
      b.vh = rnd(0, 2.5);
      b.spin = 0;
      b.last = m;
      b.lastT = M.t;
      b.kid++;
      b.recv = null;
      b.cross = false;
      emit('deflect', { m });
      if (chat() && R() < 0.3) say(`It deflects off ${m.p.name}.`);
      return;
    }
  }
}
