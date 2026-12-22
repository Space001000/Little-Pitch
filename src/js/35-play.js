/* a few words on what the goal means: his second, the leveller, the winner, a consolation */
function goalContext(s) {
  if (s.og) return '';
  /* against the club he came from */
  if (s.m.ti === 1 ? s.m.p.ex : M.oppT && s.m.p.from === M.oppT.name) return ' Against his old club!';
  const n = M.scorers.filter(x => x.pid === s.m.p.id).length,
    us = M.score[s.ti],
    them = M.score[1 - s.ti],
    late = M.half === 2 && M.t * MPS > 80;
  if (n === 3) return ' Hat-trick!';
  if (n === 2) return vp([" That's his second of the day!", ' He has two now!']);
  if (late && us === them + 1) return vp([' That has to be the winner!', ' Surely that wins it!']);
  if (us === them) return vp([' Level again!', ' All square!']);
  if (late && them - us >= 2) return ' A consolation, at least.';
  return '';
}
/* lines that fit how this one went in; M.ball has just been slowed to 0.6 by the net */
function goalHow(s) {
  const b = M.ball,
    v = hyp(b.vx, b.vy) / 0.6,
    n = s.m.p.name;
  if (s.kind === 'chip') return [`GOAL! ${n} lifts it over the keeper!`, `GOAL! Up and over the keeper!`];
  if (s.kind === 'curl') return [`GOAL! ${n} bends it in!`, `GOAL! Curled past the keeper!`];
  if (s.kind === 'head') return [`GOAL! ${n} heads it in!`];
  if (b.h > 1.5 && Math.abs(b.y - PH / 2) > 2)
    return [`GOAL! Into the top corner!`, `GOAL! ${n} picks out the top corner!`];
  if (b.h < 0.8 && v > 20) return [`GOAL! Low and hard, the keeper had no chance!`];
  return [];
}
function goal(s) {
  refCall('goal', PW / 2, PH / 2);
  M.score[s.ti]++;
  if (!s.og) s.m.p.goals++;
  const ast = !s.og && s.ast && s.ast.ti === s.ti && s.ast !== s.m ? s.ast : null;
  if (ast) ast.p.ast = (ast.p.ast || 0) + 1;
  {
    const k = s.k;
    if (k.dive > 0) {
      k.dive = 0;
      k.stun = 1.2;
    }
  }
  M.scorers.push({
    ti: s.ti,
    name: s.og ? `${s.og.p.name} (og)` : s.m.p.name,
    c: clock(),
    pen: !!s.pen && !s.og,
    p: s.og ? null : s.m.p,
    pid: s.og ? null : s.m.p.id,
    ast: ast ? ast.p.name : null,
    ...goalScore({ ...s, ti: s.ti })
  });
  M.ball.shot = null;
  {
    const b = M.ball;
    b.vx *= 0.6;
    b.vy *= 0.6;
  }
  M.net = true;
  M.recTail = 3.4;
  M.koTeam = 1 - s.ti;
  say(
    s.og
      ? `GOAL! Own goal, ${s.og.p.name} turns it into his own net!`
      : (s.kind === 'tap'
          ? (pick([0, 0]),
            vp([
              `GOAL! ${s.m.p.name} bundles it over the line!`,
              `GOAL! ${s.m.p.name} is there to finish it!`,
              `GOAL! ${s.m.p.name} slots it home!`,
              `GOAL! Never in doubt!`,
              `GOAL! The net bulges!`
            ]))
          : (pick([0, 0, 0]),
            vp([
              `GOAL! ${s.m.p.name} finds the corner!`,
              `GOAL! ${s.m.p.name} buries it!`,
              `GOAL! What a finish from ${s.m.p.name}!`,
              `GOAL! ${s.m.p.name} slots it home!`,
              `GOAL! The net bulges!`,
              ...goalHow(s)
            ]))) +
          (ast ? ` Assist: ${ast.p.name}.` : '') +
          goalContext(s),
    'goal'
  );
  M.banner = { t: 3.2, col: M.teams[s.ti].col, txt: 'GOAL!' };
  moodGoal(s.ti);
  if (s.m && s.m.ti === s.ti && s.m.p.ptype === 'legend')
    M.mood[s.ti] = clamp(M.mood[s.ti] + PT_LEGEND_GOAL, -1, 1);
  M.cele = { ti: s.ti, m: s.m, k: s.k, cx: s.ti ? 6 : PW - 6, cy: s.m.y < PH / 2 ? 6 : PH - 6 };
  M.cele.t = 0;
  /* his trademark, mostly; a scrappy goal when the game is won may only get a fist pump.
     A big goal (a banger, a moment of magic, an equaliser or winner late on) gets a pile-on */
  {
    const D = s.D || 20,
      diff = M.score[s.ti] - M.score[1 - s.ti],
      late = M.half === 2 && M.t * MPS > 70,
      big = D > 22 || s.spark || s.fk || (late && (diff === 0 || diff === 1));
    M.cele.kind = !big && D < 10 && diff >= 3 && R() < 0.5 ? 'pump' : s.m.p.cele || 'slide';
    M.cele.pile = M.cele.kind !== 'pump' && (big ? R() < 0.85 : R() < 0.3);
  }
  {
    const p = s.m.p,
      D = s.D || 20;
    p.hl = p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
    if (D > 22) {
      p.hl.bang++;
      evid(s.m, 'rocket', 2);
    }
    if (s.spark) p.hl.magic = (p.hl.magic || 0) + 1;
    if (s.kind === 'head') {
      p.hl.head++;
      evid(s.m, 'aerial', 1.5);
    }
    if (D < 11) evid(s.m, 'poacher', 1);
    if (s.kind === 'curl') evid(s.m, 'finesse', 1);
    if (s.fk) evid(s.m, 'dead', 2);
    if (
      M.lastCross &&
      M.lastCross.set &&
      M.t - M.lastCross.t < 4 &&
      M.lastCross.m.ti === s.ti &&
      M.lastCross.m !== s.m
    )
      evid(M.lastCross.m, 'dead', 1);
    if (M.lastCross && M.t - M.lastCross.t < 4 && M.lastCross.m.ti === s.ti && M.lastCross.m !== s.m)
      evid(M.lastCross.m, 'crosser', 1.5);
    if (s.m.cutT != null && M.t - s.m.cutT < 4) evid(s.m, 'inside', 1.5);
    const cn = (CELE.find(c => c[0] === M.cele.kind) || CELE[0])[1];
    M.celeSay =
      M.cele.kind !== p.cele
        ? `${p.name} keeps it low-key: a ${cn}.`
        : p.goals > 1
          ? `${p.name} with his trademark ${cn}!`
          : `${p.name} celebrates with a ${cn}!`;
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
  if (M.pass && b.last && b.last.ti !== M.pass.m.ti) M.pass = null;
  if (o) {
    const dd = hyp(b.x - o.x, b.y - o.y),
      osp = hyp(o.vx, o.vy);
    b.last = o;
    b.defl = null;
    if (o.gk || (osp < 1.3 && dd < 1.2)) {
      /* near his own goal a keeper turns away from it with the ball */
      if (o.gk && Math.abs(o.x - ownGX(o.ti)) < 1.5) o.face = dir(o.ti);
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
      let ux = o.dtx - b.x,
        uy = o.dty - b.y;
      /* close to a line he plays it along the line, not over it */
      if ((b.x < 3 && ux < 0) || (b.x > PW - 3 && ux > 0)) ux = 0;
      if ((b.y < 3 && uy < 0) || (b.y > PH - 3 && uy > 0)) uy = 0;
      if (!ux && !uy) {
        ux = PW / 2 - b.x;
        uy = PH / 2 - b.y;
      }
      const n = hyp(ux, uy) || 1,
        close = 1.3 - o.p.pas / 200 - o.p.pac / 300;
      /* he plays it off his front foot: a ball that has drifted level or behind him comes back out in front first */
      if (((b.x - o.x) * ux + (b.y - o.y) * uy) / n < 0.3) {
        b.x = o.x + (ux / n) * 0.35;
        b.y = o.y + (uy / n) * 0.35;
      }
      /* near a line he takes the pace off his touch, so the ball stays in play; otherwise it always runs a little ahead of him */
      const tv = Math.min(
        Math.max(
          osp + 0.9,
          osp + rnd(1.5, 3.5) * close * (has(o.p, 'show') ? 0.7 : 1) * (sparkOn(o, 'burst') ? 1.5 : 1)
        ),
        groundV(Math.max(0.3, toEdge(b.x, b.y, Math.atan2(uy, ux)) - 1.5), 0)
      );
      b.vx = (ux / n) * tv;
      b.vy = (uy / n) * tv;
      b.h = 0;
      b.vh = 0;
      b.spin = 0;
      o.touch = 0.28;
      /* at full tilt the ball can run away from a player who can't keep it close */
      if (sparkOn(o, 'burst') && R() < 0.12 * (1.25 - o.p.drb / 100)) {
        b.vx *= 1.9;
        b.vy *= 1.9;
        if (chat() || R() < 0.4) say(`${o.p.name} knocks it too far ahead!`);
      }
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
          /* most blocks bounce back, some spin off wide and carry on; near goal, often behind for a corner */
          const near = Math.abs(m.x - ownGX(m.ti)) < 18,
            on = R() < (near ? 0.55 : 0.4),
            a =
              Math.atan2(b.vy, b.vx) + (on ? (R() < 0.5 ? -1 : 1) * rnd(0.5, 1.1) : Math.PI + rnd(-1.2, 1.2)),
            v = hyp(b.vx, b.vy) * (on ? rnd(0.35, 0.6) : rnd(0.2, 0.4));
          b.vx = Math.cos(a) * v;
          b.vy = Math.sin(a) * v;
          b.vh = rnd(1, 4);
          b.spin = 0;
          b.last = m;
          b.defl = { m: s.m, by: m, D: s.D, ast: s.ast };
          b.lastT = M.t;
          b.kid++;
          say(pick([`Blocked by ${m.p.name}!`, `${m.p.name} throws a body in the way!`]));
          return;
        }
      }
    if (
      s.out === 'save' &&
      (s.at != null ? M.t >= s.at - DT / 2 : s.ti === 0 ? b.x >= k.x - 0.7 : b.x <= k.x + 0.7)
    ) {
      b.shot = null;
      b.last = k;
      b.defl = { m: s.m, by: k, D: s.D, ast: s.ast };
      /* he got there in time: the ball is still on the pitch side of the line */
      b.x = clamp(b.x, 0.2, PW - 0.2);
      b.lastT = M.t;
      b.kid++;
      b.spin = 0;
      if (s.tip) {
        k.p.hl = k.p.hl || { bang: 0, head: 0, tip: 0, big: 0 };
        k.p.hl.tip++;
        evid(k, 'cat', 1);
      }
      const dove = k.dive > 0;
      if (!dove) anim(k, 'pu', 0.4);
      const pace = hyp(b.vx, b.vy),
        out = (s.tip && R() < 0.6) || R() < 0.22;
      if (
        out ||
        s.tip ||
        R() < 0.15 + clamp((pace - 16) / 40, 0, 0.3) + clamp((60 - k.p.hnd) / 250, -0.06, 0.16)
      ) {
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
            ? (pick([0, 0, 0]),
              vp([
                `Fingertips! ${k.p.name} tips it away!`,
                `What a save from ${k.p.name}!`,
                `${k.p.name} just gets a hand to it!`,
                `${k.p.name} says no!`,
                `Strong hand from ${k.p.name}!`
              ]))
            : vp([
                `${k.p.name} parries it away!`,
                `Strong hand from ${k.p.name}!`,
                `${k.p.name} beats it out!`
              ]),
          '🧤'
        );
        k.sv = (k.sv || 0) + 1;
      } else {
        b.owner = k;
        emit('held', { m: s.m, k, dove });
        k.cd = rnd(1.3, 2.5);
        M.hands = k;
        b.vx = b.vy = 0;
        if (k.dive > 0) {
          k.dive = 0;
          k.stun = 0.35;
        }
        say(
          (pick([0, 0, 0]),
          vp([
            `Saved! ${k.p.name} holds on.`,
            `Big save from ${k.p.name}!`,
            `${k.p.name} gets down well to stop it.`,
            `${k.p.name} stands up tall and blocks it!`,
            `He was right behind that one.`,
            `${k.p.name} says no!`
          ])),
          '🧤'
        );
        k.sv = (k.sv || 0) + 1;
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
      if (wood || !inGoal) emit('wide', { m: s.m, D: s.D, wood });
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
          '💥'
        );
      } else {
        say(
          (pick([0, 0]),
          vp(
            b.h > 2.5
              ? [
                  `Over the bar from ${s.m.p.name}.`,
                  `${s.m.p.name} skies it.`,
                  `Into row Z!`,
                  ...(s.D < 12 ? [`He'll feel he should have scored there.`] : [])
                ]
              : offY < 1.2
                ? [
                    `Just wide! ${s.m.p.name} can't believe it.`,
                    `Inches wide!`,
                    `The crowd were already on their feet…`,
                    ...(s.D < 12 ? [`He'll feel he should have scored there.`] : [])
                  ]
                : [`${s.m.p.name} drags it wide.`, `Wide from ${s.m.p.name}.`, `${s.m.p.name} pulls it wide.`]
          )),
          offY < 1.2 && b.h < BAR + 0.6 ? '😱' : false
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
      /* a shot that goes in off the keeper or a blocking defender is the shooter's goal, not an own goal */
      df = b.defl && b.defl.by === lm && b.defl.m.ti === ti ? b.defl : null,
      og = lm && lm.ti !== ti && !df ? lm : null,
      m = df
        ? df.m
        : lm && lm.ti === ti
          ? lm
          : M.ms.filter(q => q.ti === ti && !q.gk).sort((a, c) => d2(a, b) - d2(c, b))[0];
    if (df) say(`In off ${lm.p.name}!`);
    goal({
      m,
      ti,
      k: M.gks[1 - ti],
      kind: 'tap',
      D: df ? df.D || 15 : og ? 15 : hyp(m.x - b.x, m.y - b.y),
      og,
      ast: df ? df.ast : M.pass && M.pass.m.ti === ti && M.t - M.pass.t < 15 ? M.pass.m : null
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
        if (own.skill && !own.skill.done && m !== own.skill.opp) continue;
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
        if (own.skill && !own.skill.done && m !== own.skill.opp) continue;
        if (duel(m, own)) break;
      }
    return;
  }
  if (b.shot) return;
  const sp = hyp(b.vx, b.vy);
  /* a high cross: everyone under it jumps; height, strength, Aerial threat and timing decide who gets there */
  const air = b.cross && b.h > 0.9 && b.h < 2.8 ? aerialDuel(b) : null;
  if (air === false) return;
  const cs = air
    ? [air]
    : M.ms
        .filter(
          m =>
            m.stun <= 0 &&
            d2(m, b) < (has(m.p, 'aerial') && b.h > 0.9 ? 1.5 : 1.15) &&
            b.h <
              ((b.cross && b.last && b.last.ti === m.ti) || m.gk
                ? m.gk && b.cross && b.whip
                  ? 1.9
                  : 2.3
                : 1.3) -
                (b.cross && b.whip && b.last && b.last.ti !== m.ti ? 0.15 : 0) +
                (has(m.p, 'aerial') ? 0.35 : 0) &&
            !(m === b.last && M.t - b.lastT < 0.35) &&
            !thrownBy(m) &&
            /* a keeper gets another go at a back pass he didn't take cleanly; anyone else gets one try per ball */
            (m.kid !== b.kid || sp < 4 || (m.gk && b.last && b.last.ti === m.ti))
        )
        .sort((a, c) => d2(a, b) - d2(c, b));
  for (const m of cs) {
    m.kid = b.kid;
    const mine = b.last && b.last.ti === m.ti;
    const pq = b.pq == null ? 0.6 : b.pq;
    let p = mine
      ? 0.86 + (0.08 * (m.p.pas + m.p.drb)) / 100 - Math.max(0, 0.65 - pq) * 0.55
      : 0.5 + m.p.tac / 250;
    p -= Math.max(0, sp - 15) / 40 + (b.h > 0.5 && !m.gk ? 0.15 : 0);
    if (m.gk && Math.abs(m.x - ownGX(m.ti)) < 16) p = mine ? 0.98 : 0.95;
    if (b.h > 0.9 && has(m.p, 'aerial')) p += 0.2;
    if (m === air) p = mine ? 0.9 : 0.96;
    if (R() < p) {
      if (mine && b.off && b.offKid === b.kid && b.off.includes(m)) {
        offside(m);
        return;
      }
      if (
        !m.gk &&
        sp > 5 &&
        R() <
          Math.pow(1 - (0.3 * m.p.pas + 0.2 * m.p.drb + 0.5 * tecOf(m.p)) / 100, 1.5) * 0.42 +
            Math.max(0, 0.6 - pq) * 0.35 +
            PREF.legs.touch * tiredOf(m)
      ) {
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
        m.err = (m.err || 0) + 1;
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
      m.rcvT = M.t;
      if (!mine && firstTimeClear(m)) return;
      if (headPlay(m, mine, (b.cross || b.cut) && mine)) return;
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
        m.carry = null;
        if (m.lay && m.lay.t > M.t) m.cd = Math.min(m.cd, 0.15);
        else if (!wasCross) touchForward(m);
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

/* who wins a high ball: returns the winner, null if nobody is under it, false while players are still arriving */
function aerialDuel(b) {
  let best = null,
    bs = -9,
    n = 0;
  for (const m of M.ms) {
    if (m.stun > 0 || (m === b.last && M.t - b.lastT < 0.35) || (m.kid === b.kid && m !== b.last)) continue;
    const tall = m.p.tall ? 1 : 0,
      ae = has(m.p, 'aerial') ? 1 : 0,
      reach = m.gk ? 2 : 1.7 + 0.2 * tall + 0.3 * ae,
      top = m.gk ? 2.7 : 2.05 + 0.25 * tall + 0.3 * ae,
      d = d2(m, b);
    if (d > reach || b.h > top) continue;
    n++;
    let s = 0.3 * tall + m.p.str / 220 + 0.35 * ae + R() * 0.8 - d * 0.35;
    /* the attacker runs onto it; the defender has to read it */
    if (b.last && b.last.ti === m.ti) s += 0.22;
    /* a keeper in his own six-yard area comes for it, a good one more often */
    if (m.gk && Math.abs(m.x - ownGX(m.ti)) < 8) s += 0.25 + (m.p.rch + m.p.hnd) / 400;
    if (s > bs) {
      bs = s;
      best = m;
    }
  }
  if (!best) return null;
  for (const m of M.ms) if (d2(m, b) < 2.2) m.kid = b.kid;
  if (n > 1) emit('aerial', { m: best, n });
  return best;
}
