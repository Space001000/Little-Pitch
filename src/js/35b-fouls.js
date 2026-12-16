/* ---------- fouls, cards, free kicks and penalties ---------- */
/* a tackle that missed the ball may have caught the man: rash, from behind, hot-headed. A booked player is careful */
function fouled(m, own, kind, ang, skill = 0) {
  const ps = m.p.ps,
    F = PREF.foul;
  let c = (kind === 'slide' ? 0.2 : 0.03) + (ang < -0.3 ? 0.08 : 0) + ps.tmp * 0.05 + (1 - ps.cmp) * 0.03;
  if (m.yel) c *= 0.5;
  /* beaten cleanly by a much better dribbler he is simply left behind; a lunge from behind, as the last man
     or from a hothead still catches the man */
  const gxo = ownGX(m.ti),
    lastMan = !M.ms.some(
      q => q.ti === m.ti && !q.gk && q !== m && Math.abs(q.x - gxo) < Math.abs(own.x - gxo) - 1
    ),
    desperate = ang < -0.3 || lastMan || ps.tmp > F.hothead;
  if (!desperate && skill < 0) c *= Math.max(F.cleanMin, 1 + F.cleanBeat * skill);
  if (R() >= c) return false;
  foul(m, own, kind, ang);
  return true;
}
function foul(m, own, kind, ang) {
  const ti = own.ti,
    ps = m.p.ps;
  emit('foul', { m, own, kind });
  M.fouls = M.fouls || [0, 0];
  M.fouls[m.ti]++;
  const b = M.ball,
    gx = oppGX(ti),
    /* stopping a player who was through on goal is a booking almost every time */
    through =
      fx(own.x, ti) > PW * 0.62 &&
      M.ms.filter(q => q.ti === m.ti && !q.gk && Math.abs(q.x - gx) < Math.abs(own.x - gx)).length === 0,
    yc = clamp(
      (kind === 'slide' ? 0.13 : 0.04) + (ang < -0.3 ? 0.1 : 0) + ps.tmp * 0.08 + (through ? 0.55 : 0),
      0,
      0.95
    ),
    box = inBox(own, m.ti),
    /* a clip or a tug often only makes him stumble; a lunge puts him down */
    down = R() < (kind === 'slide' ? 0.8 : 0.35);
  /* advantage: he stayed on his feet with the ball and is going somewhere, so the referee waves play on.
     A booking waits for the next stoppage */
  if (!down && !box && b.owner === own && (through || fx(own.x, ti) > PW * PREF.foul.advFrom)) {
    knock(own, rnd(0.2, 0.4), false);
    own.cd = Math.min(own.cd, 0.15);
    emit('advantage', { m, own });
    refCall('adv', own.x, own.y);
    M.refEv.px = own.x + dir(ti) * 15;
    if (R() < yc) M.lateCard = { m, through };
    say(pick([`${m.p.name} catches ${own.p.name}, but the referee plays on.`, 'Advantage played!']));
    return;
  }
  knock(own, rnd(0.6, 1.2), down);
  b.owner = null;
  b.vx = b.vy = 0;
  b.recv = null;
  b.kid++;
  say(
    pick(
      box
        ? [
            `Penalty! ${m.p.name} brings down ${own.p.name}!`,
            `${own.p.name} goes down in the box... penalty!`
          ]
        : [`Foul by ${m.p.name} on ${own.p.name}.`, `${m.p.name} clips ${own.p.name}. Free kick.`]
    ),
    box ? '⚠️' : false
  );
  refCall(box ? 'pen' : 'foul', own.x, own.y);
  if (box) M.refEv.px = gx - dir(ti) * 11;
  /* a rare straight red: denying a clear chance, or a reckless lunge from behind */
  const F = PREF.foul,
    rc =
      ((through && down ? F.redThrough : 0) + (kind === 'slide' && ang < -0.3 && down ? F.redReckless : 0)) *
      (1 - F.redTemper / 2 + F.redTemper * ps.tmp);
  if (rc > 0 && !m.gk && R() < rc) card(m, through, true);
  else if (R() < yc) card(m, through);
  const x = clamp(own.x, 1, PW - 1),
    y = clamp(own.y, 1, PH - 1);
  if (box) setRestart('pen', ti, gx - dir(ti) * 11, PH / 2, setTaker(ti, 'pen'), 3);
  else {
    const D = hyp(gx - x, PH / 2 - y),
      direct = D < 32 && Math.abs(y - PH / 2) < 20;
    /* in the final third a wide free kick is a cross: the chosen deliverer takes it */
    const crossy = !direct && fx(x, ti) > PW * 0.62,
      tk = direct ? setTaker(ti, 'free') : crossy ? chosenTaker(ti, 'cross') : null;
    setRestart('free', ti, x, y, tk, direct || tk ? 2.6 : 1.4);
    M.rs.crossy = crossy;
    M.rs.direct = direct;
    if (direct) fkWall(ti, x, y);
  }
}
function card(m, through, straight = false) {
  M.cards = M.cards || [];
  const second = straight || (m.yel && !m.gk);
  m.yel = true;
  M.cards.push({ ti: m.ti, name: m.p.name, id: m.p.id, c: clock(), red: second, straight });
  M.card = { m, t: M.t + 3.6, red: second };
  emit('card', { m, red: second });
  if (straight) {
    say(
      through
        ? `Straight red! ${m.p.name} brings him down when he was through. Off he goes.`
        : `Straight red for ${m.p.name}! That was from behind, and late.`,
      '🟥'
    );
    sendOff(m);
  } else if (second) {
    say(`Second yellow! ${m.p.name} is sent off!`, '🟥');
    sendOff(m);
  } else
    say(
      through
        ? `${m.p.name} takes one for the team. Yellow card.`
        : pick([`Yellow card for ${m.p.name}.`, `${m.p.name} goes into the book.`]),
      '🟨'
    );
}
/* off he goes: the team plays on with ten */
function sendOff(m) {
  const b = M.ball;
  if (b.owner === m) b.owner = null;
  for (const q of M.ms) if (q.mark === m) q.mark = null;
  M.ms.splice(M.ms.indexOf(m), 1);
  M.rec = [];
  M.sent = M.sent || [];
  M.sent.push(m);
}
/* who steps up: the best striker of a dead ball, specialists first */
/* the manager's chosen taker, if he is on the pitch and on his feet */
const SP_KEY = { pen: 'pen', free: 'fk', cross: 'cross', corner: 'corner' };
function chosenTaker(ti, type) {
  const T = M.teams[ti],
    id = T.sp && T.sp[SP_KEY[type]];
  return (id && M.ms.find(m => m.ti === ti && m.p.id === id && !m.gk && m.stun <= 0)) || null;
}
function setTaker(ti, type) {
  const ch = chosenTaker(ti, type);
  if (ch) return ch;
  let best = null,
    bv = -1;
  for (const m of M.ms) {
    if (m.ti !== ti || m.gk || m.stun > 0) continue;
    const p = m.p,
      v =
        p.sho +
        (type === 'pen' ? 25 * p.ps.cmp : 0.3 * p.pas) +
        (has(p, 'rocket') ? 12 : 0) +
        (has(p, 'finesse') ? 12 : 0) +
        (has(p, 'dead') ? 15 : 0) -
        (has(p, 'nervy') ? 15 : 0);
    if (v > bv) {
      bv = v;
      best = m;
    }
  }
  return best;
}
/* the wall: three or four defenders 9 metres away, on the line between ball and goal */
function fkWall(ti, x, y) {
  const dti = 1 - ti,
    gx = ownGX(dti),
    D = hyp(gx - x, PH / 2 - y),
    ux = (gx - x) / D,
    uy = (PH / 2 - y) / D,
    n = D < 24 ? 4 : 3,
    wx = x + ux * 9.15,
    wy = y + uy * 9.15;
  const ds = M.ms
    .filter(m => m.ti === dti && !m.gk)
    .sort((a, c) => hyp(a.x - wx, a.y - wy) - hyp(c.x - wx, c.y - wy))
    .slice(0, n);
  ds.forEach((m, i) => {
    const o = (i - (n - 1) / 2) * 0.75;
    M.rs.pos.set(m, [wx - uy * o, clamp(wy + ux * o, 1, PH - 1)]);
  });
}
/* penalty: everyone out of the box, the keeper on his line */
function penShape(ti) {
  const gx = oppGX(ti),
    dr = dir(ti);
  let i = 0;
  for (const m of M.ms) {
    if (m === M.rs.taker) continue;
    if (m.gk && m.ti !== ti) {
      M.rs.pos.set(m, [gx - dr * 0.4, PH / 2]);
      continue;
    }
    if (m.gk) continue;
    const k = i++;
    M.rs.pos.set(m, [gx - dr * rnd(18, 22), PH / 2 + (k % 2 ? 1 : -1) * (2 + (k >> 1) * 3.2)]);
  }
}
