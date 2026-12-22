/* ---------- duels: how a defender tries to take the ball off a carrier ---------- */
/* where the tackler is relative to the way the carrier is running: 1 in front, 0 alongside, -1 behind */
function duelAngle(m, own) {
  const sp = hyp(own.vx, own.vy);
  if (sp < 2) return 1;
  const dx = m.x - own.x,
    dy = m.y - own.y,
    d = hyp(dx, dy) || 1;
  return (dx * own.vx + dy * own.vy) / (d * sp);
}
/* a player knocked off balance: stumbles (stays up) or goes down */
function knock(m, t, down) {
  m.stun = Math.max(m.stun, t);
  m.stag = down ? 0 : t;
  /* the look of it only: a tumble (rolling over on the hard ones) or a stumble */
  if (!m.gk) anim(m, down ? 'fl' : 'sg', t, { roll: down && t > 0.8 });
  m.vx *= down ? 0.3 : 0.5;
  m.vy *= down ? 0.3 : 0.5;
  if (down) matchInjury(m);
}
function looseBall(m, v0, v1) {
  const b = M.ball,
    a = R() * 6.3,
    v = rnd(v0, v1);
  b.owner = null;
  b.kid++;
  b.last = m;
  b.lastT = M.t;
  b.vx = Math.cos(a) * v;
  b.vy = Math.sin(a) * v;
  b.vh = rnd(0, 1.5);
}
function takeBall(m) {
  const b = M.ball;
  m.cx = null;
  b.owner = m;
  b.x = m.x;
  b.y = m.y;
  b.vx = b.vy = 0;
  m.cd = m.gk ? 0.9 : rnd(0.15, 0.35);
}
/* one against one with the keeper: close control and pace against his reflexes and reach. From 0 (never) to 1 */
const roundsKeeper = (q, k) =>
  clamp(
    1 -
      PREF.keeper.duel +
      (0.45 * q.drb + 0.3 * tecOf(q) + 0.25 * q.pac - 0.6 * k.ref - 0.4 * k.rch) / PREF.keeper.duelStep -
      (has(k, 'cat') ? 0.08 : 0),
    0.12,
    0.85
  );
function gkDuel(m, own) {
  const p = m.p,
    q = own.p,
    ang = duelAngle(m, own);
  m.tcd = rnd(0.5, 0.9);
  emit('tackle', { m, own, result: 'try' });
  if (R() < 1 - roundsKeeper(q, p) + PREF.legs.duel * (tiredOf(own) - tiredOf(m))) {
    emit('tackle', { m, own, result: 'win', kind: 'stand' });
    knock(own, rnd(0.25, 0.45), false);
    /* down at his feet: he keeps hold of it, or it squirts loose when his hands aren't good */
    if (R() < 0.12 + Math.max(0, 70 - p.hnd) / 160) looseBall(m, 3, 6);
    else {
      takeBall(m);
      if (inBox(m, m.ti)) {
        M.hands = m;
        m.cd = rnd(1.3, 2.5);
        emit('hands', { m });
      }
    }
    say(
      pick([`${p.name} smothers it at ${q.name}'s feet!`, `Brave from ${p.name}, down at ${q.name}'s feet!`]),
      '🧤'
    );
    return true;
  }
  evid(own, 'show', 0.7);
  emit('tackle', { m, own, result: 'miss', kind: 'stand' });
  if (fouled(m, own, 'stand', ang, -0.5)) return true;
  knock(m, rnd(0.6, 0.9), true);
  own.cd = Math.min(own.cd, 0.15);
  own.beat = (own.beat || 0) + 1;
  say(pick([`${q.name} goes round the keeper!`, `${q.name} takes it past ${p.name}!`]), '🔥');
  return true;
}
/* returns true when the duel ended the carrier's possession or the defender committed */
function duel(m, own) {
  if (m.gk) return gkDuel(m, own);
  const p = m.p,
    q = own.p,
    ang = duelAngle(m, own),
    osp = hyp(own.vx, own.vy),
    msp = hyp(m.vx, m.vy),
    careful = m.yel ? 0.55 : 1;
  m.tcd = rnd(0.35, 0.8) * (1.4 - p.agg);
  emit('tackle', { m, own, result: 'try' });
  const wall = has(p, 'wall') ? 0.12 : 0,
    tired = PREF.legs.duel * (tiredOf(own) - tiredOf(m)),
    skill =
      (p.tac - (0.7 * q.drb + 0.3 * tecOf(q))) / 100 +
      (p.str - q.str) / 300 +
      1.5 * ((m.cf || 0) - (own.cf || 0));
  /* shoulder to shoulder when running alongside each other */
  if (!m.gk && Math.abs(ang) < 0.45 && osp > 3.5 && msp > 3.5 && R() < 0.6) {
    const pw = clamp(0.38 + (p.str - q.str) / 120 + wall + tired, 0.1, 0.85);
    if (R() < pw) {
      emit('tackle', { m, own, result: 'win', kind: 'shoulder' });
      evid(m, 'wall', 0.4);
      knock(own, rnd(0.3, 0.5), false);
      takeBall(m);
      if (chat() && R() < 0.5) say(`${p.name} muscles ${q.name} off the ball.`);
      return true;
    }
    emit('tackle', { m, own, result: 'miss', kind: 'shoulder' });
    knock(m, rnd(0.2, 0.35), false);
    if (chat() && R() < 0.3) say(`${q.name} holds off ${p.name}.`);
    return false;
  }
  /* most defenders stay on their feet and wait; aggressive ones go in, a booked one thinks twice */
  if (!m.gk && R() > (0.3 + 0.55 * p.agg) * careful) {
    emit('tackle', { m, own, result: 'jockey' });
    return false;
  }
  /* from the side or behind on a runner: a slide tackle */
  const gxo = ownGX(m.ti),
    lastMan =
      M.ms.filter(
        q2 => q2.ti === m.ti && !q2.gk && q2 !== m && Math.abs(q2.x - gxo) < Math.abs(own.x - gxo) - 1
      ).length === 0;
  if (!m.gk && ang < 0.3 && osp > 3 && R() < (lastMan ? 0.3 + 0.35 * p.agg : 0.06 + 0.14 * p.agg) * careful) {
    const pw = clamp(0.42 + skill + wall + tired - (ang < -0.4 ? 0.1 : 0), 0.15, 0.8);
    knock(m, rnd(0.8, 1.2), true);
    m.slide = 0.6;
    m.slA = Math.atan2(own.y - m.y, own.x - m.x);
    if (R() < pw) {
      emit('tackle', { m, own, result: 'win', kind: 'slide' });
      evid(m, 'wall', 0.5);
      knock(own, rnd(0.5, 0.9), R() < 0.45);
      looseBall(m, 4, 9);
      if (chat() && R() < 0.6)
        say(pick([`Sliding tackle from ${p.name}!`, `${p.name} slides in and takes the ball.`]), '🛡️');
      return true;
    }
    emit('tackle', { m, own, result: 'miss', kind: 'slide' });
    if (fouled(m, own, 'slide', ang, skill)) return true;
    own.cd = Math.min(own.cd, 0.2);
    if (chat() && R() < 0.4) say(`${p.name} goes to ground and misses.`);
    return true;
  }
  /* a standing tackle */
  const pw = clamp(0.34 + skill + wall + tired + (ang > 0.3 ? 0.05 : -0.08), 0.15, 0.8);
  if (R() < pw) {
    evid(m, 'wall', 0.5);
    emit('tackle', { m, own, result: 'win', kind: 'stand' });
    m.tw = (m.tw || 0) + 1;
    const hard = R() < 0.08 + 0.2 * p.agg;
    knock(own, hard ? rnd(0.5, 0.9) : rnd(0.25, 0.45), hard);
    if (R() < 0.55) takeBall(m);
    else looseBall(m, 2.5, 5);
    if (chat() && R() < 0.5)
      say(
        pick(
          hard
            ? [`${q.name} ends up on the floor.`, `Crunching tackle by ${p.name}!`]
            : [`${p.name} wins it back.`, `${p.name} nicks it off ${q.name}.`, `Good tackle by ${p.name}.`]
        ) &&
          vp(
            hard
              ? [`${q.name} ends up on the floor.`, `Crunching tackle by ${p.name}!`]
              : [
                  `${p.name} wins it back.`,
                  `${p.name} nicks it off ${q.name}.`,
                  `Good tackle by ${p.name}.`,
                  `Timed to perfection by ${p.name}.`,
                  `${p.name} snuffs it out.`,
                  ...((m.tw || 0) >= 3 ? [`Nothing gets past ${p.name} today.`] : [])
                ]
          )
      );
    return true;
  }
  evid(own, 'show', 0.5);
  emit('tackle', { m, own, result: 'miss', kind: 'stand' });
  if (fouled(m, own, 'stand', ang, skill)) return true;
  /* beaten: he turns and has to come again; a big lunge puts him on his backside */
  knock(m, rnd(0.4, 0.8), R() < 0.1 * p.agg);
  own.cd = Math.min(own.cd, 0.2);
  own.beat = (own.beat || 0) + 1;
  if (chat() && R() < 0.3)
    say(
      pick([
        `${q.name} skips past ${p.name}!`,
        `${p.name} dives in and misses.`,
        `Nutmeg! ${q.name} leaves ${p.name} behind.`
      ])
    );
  return true;
}
