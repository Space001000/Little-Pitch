/* ---------- a penalty shoot-out: a level cup tie goes straight to penalties. Five each, then sudden death.
   Every kick is taken at the same goal, by the same rules as a penalty in the match (penPlan) ---------- */
const SO_BEST = 5,
  SO_LINE = PW - 22; /* where the two teams stand and watch */
const soScore = ti => M.so.kicks[ti].filter(Boolean).length;
/* who has won it, or -1 while it can still go either way */
function soWinner() {
  const [a, b] = M.so.kicks.map(k => k.length),
    [x, y] = [soScore(0), soScore(1)];
  if (Math.max(a, b) > SO_BEST) return a === b && x !== y ? (x > y ? 0 : 1) : -1;
  if (x > y + SO_BEST - b) return 0;
  if (y > x + SO_BEST - a) return 1;
  return -1;
}
/* the manager's penalty taker first, then the best from the spot; the keeper only when everyone has had a go */
function soOrder(ti) {
  const ch = chosenTaker(ti, 'pen'),
    v = m => (m === ch ? 1e3 : 0) - (m.gk ? 1e3 : 0) + penSkill(m.p);
  return M.ms.filter(m => m.ti === ti).sort((a, b) => v(b) - v(a) || (a.p.id < b.p.id ? -1 : 1));
}
function startShootout() {
  const b = M.ball;
  Object.assign(b, { vx: 0, vy: 0, vh: 0, h: 0, owner: null, shot: null, recv: null });
  M.wait = [];
  M.side = [];
  M.rs = M.dead = M.hands = M.cele = M.counter = M.lateCard = null;
  M.banner = { t: 2.6, col: '#e9efe6', txt: 'PENALTIES' };
  refCall('whistle', PW / 2, PH / 2);
  say("That's the final whistle, and they can't be separated. It goes to penalties.", '⏱️');
  M.pause = 2.4;
  M.after = soSetup;
}
function soSetup() {
  const n = [0, 0];
  for (const m of M.ms) {
    Object.assign(m, { stun: 0, dive: 0, diveIn: 0, vx: 0, vy: 0, run: 0, mark: null, head: false, spd: 0 });
    /* two lines, one either side of the middle, shoulder to shoulder */
    const side = m.ti ? 1 : -1;
    if (m.gk) {
      /* the keepers wait beside the goal */
      m.soX = PW - 3;
      m.soY = PH / 2 + side * 13;
    } else {
      const i = n[m.ti]++;
      m.soX = SO_LINE - i * 1.7;
      m.soY = PH / 2 + side * 7;
    }
    [m.x, m.y] = [m.soX, m.soY];
    m.px = m.x;
    m.py = m.y;
    m.face = 1;
  }
  M.cx = null;
  M.so = { first: R() < 0.5 ? 0 : 1, kicks: [[], []], order: [soOrder(0), soOrder(1)], ph: 'walk', t: 0 };
  say(`${M.teams[M.so.first].name} will go first.`);
  soNext();
}
function soNext() {
  const S = M.so,
    ti = (S.kicks[0].length + S.kicks[1].length) % 2 ? 1 - S.first : S.first,
    b = M.ball;
  S.ti = ti;
  S.m = S.order[ti][S.kicks[ti].length % S.order[ti].length];
  S.k = M.gks[1 - ti];
  /* a keeper who was sent off or went off hurt: the goal is kept by whoever is in goal now */
  if (!M.ms.includes(S.k)) S.k = M.ms.find(m => m.ti !== ti && m.gk) || M.ms.find(m => m.ti !== ti);
  S.ph = 'walk';
  S.t = 0;
  S.res = null;
  M.net = false;
  Object.assign(b, { x: PW - 11, y: PH / 2, vx: 0, vy: 0, h: 0, vh: 0, spin: 0, owner: null, shot: null });
  b.px = b.x;
  b.py = b.y;
  b.ph = 0;
  b.last = S.m;
  const need = S.kicks[ti].length >= SO_BEST - 1 && soScore(ti) < soScore(1 - ti);
  say(
    need && soIfMiss(ti)
      ? `${S.m.p.name} has to score to keep them in it.`
      : vp([
          `${S.m.p.name} makes the walk.`,
          `Next up, ${S.m.p.name}.`,
          `${S.m.p.name} puts the ball on the spot.`
        ])
  );
}
/* would a miss here end it? */
function soIfMiss(ti) {
  M.so.kicks[ti].push(0);
  const w = soWinner();
  M.so.kicks[ti].pop();
  return w === 1 - ti;
}
function soResult(ok) {
  const S = M.so,
    n = S.m.p.name,
    k = S.k.p.name;
  S.res = ok ? 'goal' : S.plan.out;
  S.kicks[S.ti].push(ok ? 1 : 0);
  say(
    ok
      ? vp([`${n} scores.`, `${n} sends it into the net!`, `No mistake from ${n}.`])
      : S.res === 'save'
        ? vp([`Saved! ${k} guessed right.`, `${k} saves it!`])
        : vp([`${n} puts it wide!`, `${n} misses the target!`]),
    ok ? '⚽' : S.res === 'save' ? '🧤' : '❌'
  );
  emit('soKick', { m: S.m, k: S.k, res: S.res });
}
function soStep() {
  const S = M.so,
    b = M.ball,
    m = S.m,
    k = S.k;
  S.t += DT;
  M.t += DT;
  for (const q of M.ms) {
    q.tx = q.soX;
    q.ty = q.soY;
    q.spd = 0.6;
  }
  if (S.ph === 'walk' || S.ph === 'ready') {
    k.tx = PW - 0.4;
    k.ty = PH / 2;
    k.spd = 0.9;
    m.tx = PW - 14;
    m.ty = PH / 2 + 0.4;
    m.spd = 0.75;
  }
  if (S.ph === 'walk') {
    if ((d2(m, { x: m.tx, y: m.ty }) < 0.7 && d2(k, { x: k.tx, y: k.ty }) < 0.7) || S.t > 9) {
      S.ph = 'ready';
      S.t = 0;
    }
  } else if (S.ph === 'ready') {
    m.face = 1;
    k.face = -1;
    if (S.t > 0.9) {
      S.ph = 'run';
      S.t = 0;
    }
  } else if (S.ph === 'run') {
    m.tx = b.x + 1;
    m.ty = b.y;
    m.spd = 0.9;
    k.tx = PW - 0.4;
    k.ty = PH / 2;
    if (d2(m, b) < 0.7 || S.t > 2) soKick();
  } else {
    /* the ball is on its way, or the kick is over */
    m.tx = m.x;
    m.ty = m.y;
    m.spd = 0;
    k.tx = k.x;
    k.ty = k.y;
    if (S.ph === 'fly') {
      k.tx = PW - 0.4;
      k.ty = S.plan.ky;
      k.spd = 2;
      if (S.plan.out === 'save' && b.x >= k.x - 0.7) {
        b.shot = null;
        b.vx = -b.vx * 0.25;
        b.vy = (Math.sign(b.y - PH / 2) || 1) * rnd(4, 7);
        b.vh = 2;
        S.ph = 'over';
        S.t = 0;
        soResult(false);
      } else if (b.x >= PW || S.t > 2.5) {
        b.shot = null;
        S.ph = 'over';
        S.t = 0;
        M.net = S.plan.out === 'goal';
        soResult(S.plan.out === 'goal');
      }
    } else if (S.t > 1.7) {
      const w = soWinner();
      if (w >= 0) {
        soEnd(w);
        return;
      }
      soNext();
      return;
    }
  }
  phys(b);
  if (M.net) netClamp(b);
  else boards(b);
  for (const q of M.ms) {
    /* standing about in a shoot-out tires nobody */
    const f = q.fit;
    move(q);
    q.fit = f;
    if (q !== m && q !== k && hyp(q.vx, q.vy) < 0.4) q.face = 1;
  }
  k.face = -1;
  if (M.banner) M.banner.t -= DT;
  refTick();
}
function soKick() {
  const S = M.so,
    b = M.ball,
    { m, k } = S,
    P = (S.plan = penPlan(m, k)),
    D = PW - b.x,
    t = Math.max(0.15, (D / P.v) * 1.08);
  launch(b, b.x, b.y, PW + 0.5, P.ty, P.v, Math.max(0, (P.hT - 0.15 + 4.9 * t * t) / t), 0);
  b.h = 0.15;
  b.kid++;
  b.shot = { m, ti: m.ti, k, out: P.out, ky: P.ky };
  m.kickT = M.t;
  anim(m, 'sh', 0.42);
  k.diveIn = Math.max(0.001, D / (P.v * 0.93) - 0.45);
  k.diveDir = Math.sign(P.ky - k.y) || 1;
  S.ph = 'fly';
  S.t = 0;
}
function soEnd(w) {
  const S = M.so,
    hero = S.ti === w ? S.m : S.k,
    [a, b] = [soScore(w), soScore(1 - w)];
  S.w = w;
  S.end = true;
  say(`${M.teams[w].name} win it ${a}–${b} on penalties!`, 'goal');
  M.banner = { t: 4, col: M.teams[w].col, txt: M.cup && M.cup.final ? 'CUP WINNERS!' : 'THROUGH!' };
  refCall('whistle', PW / 2, PH / 2);
  M.net = false;
  M.celeSay = null;
  for (const m of M.ms) m.stun = m.dive = m.diveIn = 0;
  M.cele = {
    ti: w,
    m: hero,
    k: S.ti === w ? S.k : S.m,
    cx: PW - 18,
    cy: PH / 2 + (w ? 12 : -12),
    t: 0,
    kind: hero.p.cele || 'slide',
    pile: true
  };
  M.pause = 5;
  M.after = () => {
    M.cele = null;
    M.ftWalked = true;
    fulltime();
  };
}
/* which side won the match, shoot-out included; -1 for a draw */
const winnerTi = () =>
  M.score[0] !== M.score[1] ? (M.score[0] > M.score[1] ? 0 : 1) : M.so && M.so.w != null ? M.so.w : -1;
/* the kicks so far as dots for the scoreboard: the last five each */
const soDots = ti =>
  `<span class="sod">${[...M.so.kicks[ti].slice(-5), ...Array(Math.max(0, 5 - M.so.kicks[ti].length)).fill(null)].map(x => `<i class="${x == null ? '' : x ? 'ok' : 'no'}"></i>`).join('')}</span>`;
