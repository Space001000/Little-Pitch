/* ---------- the referee: purely visual. He follows play, whistles, shows cards and points to the spot.
   Nothing in the match reads his state and he never calls R(), so seeded matches are unchanged. ---------- */
const REF_P = { id: 'ref', skin: '#e2b98f', hair: '#3a2a1e', hs: 0, beard: false, build: 1, tall: 1 };
const REF_KIT = { shirt: '#d4ee3a', shorts: '#17191e', sock: '#17191e', plain: true };
/* something the referee reacts to: a foul, a penalty, a goal, offside, half- or full-time */
function refCall(kind, x, y) {
  M.refEv = { kind, x, y, t0: M.rt || 0 };
}
function refTick() {
  if (!M.ref) M.ref = { x: PW / 2 - 6, y: PH / 2 + 12, vx: 0, vy: 0, face: 1, ph: 0 };
  const r = M.ref,
    b = M.ball;
  r.px = r.x;
  r.py = r.y;
  M.rt = (M.rt || 0) + DT;
  const e = M.refEv,
    age = e ? M.rt - e.t0 : 99;
  let tx, ty, sp;
  if (M.walkOff) {
    tx = PW / 2 + 1;
    ty = -2;
    sp = 1.6;
  } else if (M.card && M.card.t > M.t && M.ms.includes(M.card.m)) {
    const m = M.card.m;
    tx = m.x + (r.x < m.x ? -3 : 3);
    ty = m.y + 0.8;
    sp = 6.8;
  } else if (e && age < 2.4 && (e.kind === 'foul' || e.kind === 'pen')) {
    tx = e.x + (r.x < e.x ? -3.5 : 3.5);
    ty = e.y + (r.y < e.y ? -2.5 : 2.5);
    sp = 6.8;
  } else {
    /* the classic diagonal: a little behind play, on the open side, 10-14 m from the ball */
    const bx = b.x,
      by = b.y;
    tx = bx - 5 * (bx > r.x ? 1 : -1) * 0.6;
    ty = by + (by < PH / 2 ? 11 : -11);
    sp = 5;
  }
  tx = clamp(tx, -1, PW + 1);
  ty = clamp(ty, -2, PH + 1);
  /* never stand on the ball */
  const db = hyp(tx - b.x, ty - b.y);
  if (db < 6 && !M.walkOff) {
    const k = 6 / Math.max(db, 0.1);
    tx = b.x + (tx - b.x) * k;
    ty = b.y + (ty - b.y) * k;
  }
  const dx = tx - r.x,
    dy = ty - r.y,
    d = hyp(dx, dy);
  /* a small dead zone so he doesn't twitch with every touch */
  const want = d < 2.5 ? 0 : Math.min(sp, (d - 2) * 1.2);
  const wx = d > 0 ? (dx / d) * want : 0,
    wy = d > 0 ? (dy / d) * want : 0;
  r.vx += (wx - r.vx) * Math.min(1, DT * 4);
  r.vy += (wy - r.vy) * Math.min(1, DT * 4);
  r.x += r.vx * DT;
  r.y += r.vy * DT;
  const s = hyp(r.vx, r.vy);
  r.ph += s * DT * 2.4;
  if (s > 0.6) r.face = r.vx >= 0 ? 1 : -1;
  else if (refPose() === 'q') r.face = refPointX() >= r.x ? 1 : -1;
  else if (M.card && M.card.t > M.t) r.face = M.card.m.x >= r.x ? 1 : -1;
  else r.face = b.x >= r.x ? 1 : -1;
}
/* where he points: the penalty spot, or the centre spot after a goal */
const refPointX = () => (M.refEv && (M.refEv.kind === 'pen' || M.refEv.kind === 'adv') ? M.refEv.px : PW / 2);
function refPose() {
  const r = M.ref,
    e = M.refEv,
    age = e ? M.rt - e.t0 : 99;
  if (M.card && M.card.t > M.t && M.ms.includes(M.card.m) && hyp(M.card.m.x - r.x, M.card.m.y - r.y) < 4.5)
    return 'p';
  if (e && e.kind === 'pen' && age > 0.7 && age < 3.2) return 'q';
  if (e && e.kind === 'adv' && age < 1.6) return 'q';
  if (e && e.kind === 'goal' && age > 0.8 && age < 3) return 'q';
  return hyp(r.vx, r.vy) > 0.7 ? 'r' + (Math.floor(r.ph * 0.6) % 4) : 'i';
}
const refWhistle = () => M.refEv && M.refEv.kind !== 'adv' && M.rt - M.refEv.t0 < 0.9;
/* drawn in the depth-sorted pass with the players */
function drawRef(c, sx, sy) {
  const fr = refPose();
  drawGuy(c, sprite(REF_P, REF_KIT, fr), sx, sy, M.ref.face, 0, 0);
  if (fr === 'p' && M.card) {
    const cx = sx + (M.ref.face > 0 ? 3 : -6),
      cy = sy - 27;
    c.fillStyle = OUT;
    c.fillRect(cx - 1, cy - 1, 5, 7);
    c.fillStyle = M.card.red ? '#e23b3b' : '#ffd23a';
    c.fillRect(cx, cy, 3, 5);
  }
  if (refWhistle()) {
    /* a little speech bubble with a "!" */
    const bx = sx + (M.ref.face > 0 ? 2 : -9),
      by = sy - 31;
    c.fillStyle = OUT;
    c.fillRect(bx - 1, by - 1, 9, 9);
    c.fillStyle = '#fff';
    c.fillRect(bx, by, 7, 7);
    c.fillRect(bx + (M.ref.face > 0 ? 0 : 5), by + 7, 2, 2);
    c.fillStyle = OUT;
    c.fillRect(bx + 3, by + 1, 1, 3);
    c.fillRect(bx + 3, by + 5, 1, 1);
  }
}
