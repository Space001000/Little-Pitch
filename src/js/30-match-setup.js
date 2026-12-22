/* ---------- match engine ---------- */
const PW = 105,
  PH = 68,
  DT = 1 / 30,
  /* TEMPO: how much faster than real time play runs at 1x; MPS: match minutes per second of play */
  TEMPO = 1.3,
  MPS = 0.3 / TEMPO;
let ZOOM = 'wide',
  NAMES = true;
try {
  ZOOM = localStorage.getItem('littlepitch.zoom') || 'wide';
  NAMES = localStorage.getItem('littlepitch.names') !== 'off';
} catch (e) {}
let M = null,
  speed = 1,
  lastTs = 0,
  acc = 0,
  raf = 0;
const dir = ti => (ti ? -1 : 1),
  oppGX = ti => (ti ? 0 : PW),
  ownGX = ti => (ti ? PW : 0);
const d2 = (a, b) => hyp(a.x - b.x, a.y - b.y);
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    l = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1);
  return hyp(px - ax - t * dx, py - ay - t * dy);
}
let nextSeed = null;
/* no opponent given: our league match. With one: a friendly, or a cup tie when cup = {r, final, home} */
function startMatch(fr, cup) {
  if (fr && !fr.squad) fr = null;
  if (!fr) cup = null;
  const seed = nextSeed ?? newSeed();
  nextSeed = null;
  seedRng(seed);
  const comp = cup ? 'cup' : fr ? 'fr' : 'lg',
    [h, a] = fr ? (cup && cup.home ? [-1, 0] : [0, -1]) : myFixture(),
    oi = h === 0 ? a : h,
    opp = fr || G.teams[oi];
  extFresh(opp);
  autoPick(opp, comp);
  /* every team needs a familiarity for every style: friendlies saved before Counter existed lacked one,
     and a missing value poisons every decision (the keeper and full-back just pass to each other) */
  for (const T of [US(), opp]) {
    T.fam = T.fam || {};
    for (const k in STYLES) if (!(T.fam[k] >= 0)) T.fam[k] = 40;
  }
  benchInjured(US(), comp);
  const home = h === 0 ? US() : opp,
    kits = new Map(
      wornKits(home, home === opp ? US() : opp).map((k, i) => [i ? (home === opp ? US() : opp) : home, k])
    );
  const mk = (T, ti) => ({
    name: T.name,
    col: kits.get(T).col,
    col2: kits.get(T).col2,
    tactic: { ...T.tactic },
    fam: T.fam,
    club: T,
    style0: T.tactic.style,
    sp: T.sp,
    ti
  });
  M = {
    t: 0,
    half: 1,
    score: [0, 0],
    teams: [mk(US(), 0), mk(opp, 1)],
    home: h === 0 ? 0 : 1,
    oi,
    friendly: !!fr && !cup,
    cup: cup || null,
    comp,
    oppT: opp,
    subs: [0, 0],
    ms: [],
    stop: ri(1, 4),
    ball: {
      x: PW / 2,
      y: PH / 2,
      vx: 0,
      vy: 0,
      h: 0,
      vh: 0,
      owner: null,
      last: null,
      lastT: -9,
      kid: 0,
      recv: null,
      shot: null,
      cross: false,
      spin: 0,
      rot: 0
    },
    seed,
    state: 'play',
    pause: 0,
    line: [25, 25],
    log: [],
    shots: [0, 0],
    ont: [0, 0],
    poss: [0.01, 0.01],
    scorers: [],
    lastMsgT: -9,
    skip: false
  };
  planStart();
  mgrStart();
  M.lift = M.friendly || (cup && cup.final) ? 0 : homeLift(M.home);
  [US(), opp].forEach((T, ti) => {
    const sl = FORM[T.tactic.form];
    T.squad.slice(0, 11).forEach((p, i) => {
      persona(p);
      M.ms.push({
        p,
        ti,
        sl: sl[i],
        cf: comfAt(p, sl[i]) + (ti === M.home ? M.lift : 0),
        gk: sl[i][2] === 'GK',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        spd: 0.6,
        rt: 0,
        touch: 0,
        dive: 0,
        diveDir: 1,
        eng: false,
        dtx: 0,
        dty: 0,
        stun: 0,
        run: 0,
        mark: null,
        ox: rnd(-2, 2),
        oy: rnd(-2, 2),
        fit: legsAt(p),
        fit0: legsAt(p),
        cd: 0,
        tcd: 0,
        ph: R() * 6,
        kid: -1,
        face: dir(ti),
        head: false
      });
    });
  });
  M.gks = [M.ms.find(m => m.ti === 0 && m.gk) || M.ms[0], M.ms.find(m => m.ti === 1 && m.gk) || M.ms[11]];
  giveArmband();
  M.lead = [0, 1].map(ti =>
    clamp((Math.max(...M.ms.filter(m => m.ti === ti).map(m => m.p.ps.ldr)) - 0.62) / 0.38, 0, 1)
  );
  M.wob = [0, 0];
  M.mood = [0, 0];
  M.moodSaid = [0, 0];
  /* the home crowd's favourite in the side lifts everyone a little */
  const legend =
    !M.friendly && !(cup && cup.final) && M.ms.find(m => m.ti === M.home && m.p.ptype === 'legend');
  if (legend) M.mood[M.home] = PT_LEGEND_KO;
  kickoff(0);
  const at = cup && cup.final ? 'the County Ground' : groundOf(M.home === 0 ? US() : opp);
  if (cup) say(`Kick-off at ${at} in the ${CUP_N} ${CUP_ROUNDS[cup.r].toLowerCase()} against ${opp.name}!`);
  else
    say(
      fr
        ? `Kick-off at ${at} in the friendly against ${opp.name}!`
        : `Kick-off at ${at}! ${US().name} get us under way.`
    );
  if (legend) say(`The home crowd sing ${legend.p.name}'s name as the teams line up.`, false, true);
  {
    const q = M.ms.filter(m => m.p.sup);
    if (q.length && R() < 0.7) {
      const m = pick(q);
      say(`${m.p.name} ${m.p.sup}.`);
    }
  }
  $('#hub').style.display = 'none';
  $('#match').style.display = 'block';
  $('#skip').disabled = false;
  planUI(true);
  $('#mHome').innerHTML =
    badgeH(US()) + `<span>${esc(US().name)}${M.home === 0 || (cup && cup.final) ? '' : ' (A)'}</span>`;
  $('#mAway').innerHTML =
    `<span>${esc(opp.name)}${M.home === 1 || (cup && cup.final) ? '' : ' (A)'}</span>` + badgeH(opp);
  window.scrollTo({ top: 0 });
  lastTs = performance.now();
  acc = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

function kickoff(ti) {
  M.cele = null;
  M.possTi = ti;
  M.counter = null;
  M.rs = null;
  M.hands = null;
  M.dead = null;
  M.net = false;
  M.walk = false;
  const b = M.ball;
  Object.assign(b, {
    x: PW / 2,
    y: PH / 2,
    vx: 0,
    vy: 0,
    h: 0,
    vh: 0,
    owner: null,
    shot: null,
    recv: null,
    cross: false
  });
  b.kid++;
  for (const m of M.ms) {
    const nx = m.gk ? 0.03 : Math.min(m.sl[0] * 0.85, 0.44);
    m.x = m.ti ? PW - nx * PW : nx * PW;
    m.y = m.sl[1] * PH;
    m.vx = m.vy = 0;
    m.cd = 0;
    m.head = false;
    m.cx = null;
    m.rt = R() * 0.5;
    m.stun = 0;
    m.run = 0;
    m.mark = null;
  }
  const k = M.ms.filter(m => m.ti === ti && !m.gk).sort((a, c) => d2(a, b) - d2(c, b))[0];
  k.x = PW / 2 - dir(ti) * 0.8;
  k.y = PH / 2;
  b.owner = k;
  k.cd = 0.6;
  M.pause = 0.9;
}
function clock() {
  if (M.so) return 'pens';
  const m = Math.floor(M.t * MPS);
  return M.half === 1 ? (m > 45 ? `45+${m - 45}'` : `${m}'`) : m > 90 ? `90+${m - 90}'` : `${m}'`;
}
/* big: 'goal' for goals; an icon (or true) for a big moment; nothing for normal play */
/* a throw-in: the thrower can't play the ball again until another player has touched it */
const thrownBy = m => M.ball.thrower === m && M.ball.last === m;
function say(t, big, quiet) {
  if (!M) return;
  const e = { c: clock(), t, big, n: (M.logN = (M.logN || 0) + 1) };
  M.log.unshift(e);
  (M.hist = M.hist || []).push(e);
  if (M.hist.length > 400) M.hist.shift();
  M.log.length = Math.min(M.log.length, 7);
  if (!quiet) M.lastMsgT = M.t;
  M.dirty = true;
}
/* a cosmetic choice of words: never the engine's dice */
const vp = a => a[Math.floor(RV() * a.length)];
const chat = () => M.t - M.lastMsgT > 3.5;
