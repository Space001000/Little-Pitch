/* ---------- dead ball, goal sequence and instant replay ---------- */
function deadBall(fn, dur) {
  const b = M.ball;
  if (M.dead || M.rs) return;
  M.outX = b.x;
  M.dead = { t: 0, dur, fn };
  b.owner = null;
  b.recv = null;
  b.off = null;
  b.kid++;
}
function boards(b) {
  if (b.x < -6) {
    b.x = -6;
    b.vx = Math.abs(b.vx) * 0.3;
  }
  if (b.x > PW + 6) {
    b.x = PW + 6;
    b.vx = -Math.abs(b.vx) * 0.3;
  }
  if (b.y < -4.2) {
    b.y = -4.2;
    b.vy = Math.abs(b.vy) * 0.3;
  }
  if (b.y > PH + 6) {
    b.y = PH + 6;
    b.vy = -Math.abs(b.vy) * 0.3;
  }
}
function deadTick() {
  const b = M.ball;
  M.dead.t += DT;
  phys(b);
  boards(b);
  if (M.dead.t >= M.dead.dur) {
    const f = M.dead.fn;
    M.dead = null;
    f();
    M.outX = null;
  }
}
function netClamp(b) {
  const left = b.x < PW / 2;
  if (left && b.x < -2) {
    b.x = -2;
    b.vx = Math.abs(b.vx) * 0.15;
  }
  if (!left && b.x > PW + 2) {
    b.x = PW + 2;
    b.vx = -Math.abs(b.vx) * 0.15;
  }
  if (Math.abs(b.y - PH / 2) > 3.4) {
    b.y = PH / 2 + Math.sign(b.y - PH / 2) * 3.4;
    b.vy *= -0.3;
  }
  if (b.h > 2.2) {
    b.h = 2.2;
    b.vh = Math.min(0, b.vh);
  }
}
const homeSpot = m => {
  const nx = m.gk ? 0.03 : Math.min(m.sl[0] * 0.85, 0.44);
  return [m.ti ? PW - nx * PW : nx * PW, m.sl[1] * PH];
};
function rec() {
  const b = M.ball;
  (M.rec = M.rec || []).push({
    /* also the looks that live outside the player's pose: a celebration, a burst's dust, the spark's glint */
    m: M.ms.map(m => [
      m.x,
      m.y,
      m.face,
      m.stun,
      m.dive || 0,
      m.diveDir || 1,
      pixFrame(m, M),
      (l => (l ? [l.mode, l.hop] : null))(celeLook(m)),
      sparkOn(m, 'burst') && hyp(m.vx, m.vy) > 3 ? 1 : 0,
      m.spark && M.t - m.spark.t0 < 0.7 ? M.t - m.spark.t0 : -1,
      (l => (l ? [l.mode, l.hop, l.flip ? 1 : 0, l.fx || 0] : 0))(animLook(m))
    ]),
    b: [b.x, b.y, heldH() ?? b.h, b.rot || 0, M.ms.indexOf(b.owner)],
    /* how far the commentary had got: the replay shows the log in step */
    l: M.logN || 0,
    /* who the camera follows: the scorer, once his celebration is under way */
    c: M.cele && M.pause < 4.1 ? M.ms.indexOf(M.cele.m) : -1
  });
  if (M.rec.length > 300) M.rec.shift();
}
/* the last goal's frames, kept for the replay viewer after the match */
function keepGoalClip() {
  const g = M.scorers[M.scorers.length - 1];
  if (g && !g.clip) {
    const fr = (M.rec || []).slice(-Math.round(8.7 / DT));
    g.clip = { fr, ms: M.ms.slice(), log: clipLog(fr) };
  }
}
/* the commentary said during a clip's frames */
const clipLog = fr =>
  fr.length && fr[0].l != null
    ? (M.hist || [])
        .filter(e => e.n > fr[0].l && e.n <= fr[fr.length - 1].l)
        .map(({ c, t, big, n }) => ({ c, t, big, n }))
    : [];
function startReplay() {
  const fr = (M.rec || []).slice(-Math.round(8.7 / DT));
  if (M.skip || fr.length < 10) {
    walkBack();
    return;
  }
  M.cele = null;
  M.net = false;
  M.banner = null;
  M.cx = null;
  M.replay = {
    fr,
    i: 0,
    acc: 0,
    log: clipLog(fr),
    save: { ms: M.ms.map(m => [m.x, m.y, m.px, m.py, m.face, m.stun, m.dive, m.diveDir]), b: { ...M.ball } }
  };
}
function endReplay() {
  const R_ = M.replay;
  if (!R_) return;
  M.replay = null;
  if (R_.goty) {
    gotyEnd();
    return;
  }
  if (R_.post) {
    endPostReplay(R_);
    return;
  }
  R_.save.ms.forEach((v, i) => {
    const m = M.ms[i];
    [m.x, m.y, m.px, m.py, m.face, m.stun, m.dive, m.diveDir] = v;
    m.rf = null;
  });
  Object.assign(M.ball, R_.save.b);
  walkBack();
}
function walkBack() {
  M.cele = null;
  M.net = false;
  M.banner = null;
  const b = M.ball;
  Object.assign(b, { x: PW / 2, y: PH / 2, vx: 0, vy: 0, h: 0, vh: 0, owner: null, shot: null });
  b.px = b.x;
  b.py = b.y;
  b.ph = 0;
  M.cx = null;
  M.walk = true;
  M.pause = 2.6;
  M.after = () => {
    M.walk = false;
    kickoff(M.koTeam);
  };
}
function applyReplay() {
  const R_ = M.replay,
    f0 = R_.fr[R_.i],
    f1 = R_.fr[Math.min(R_.i + 1, R_.fr.length - 1)];
  M.ms.forEach((m, j) => {
    const a = f0.m[j],
      c = f1.m[j];
    m.px = a[0];
    m.py = a[1];
    m.x = c[0];
    m.y = c[1];
    m.face = c[2];
    m.stun = c[3];
    m.dive = c[4];
    m.diveDir = c[5];
    m.rf = c[6];
    m.rCel = c[7] || null;
    R_.cm = f1.c >= 0 ? M.ms[f1.c] : null;
    m.rBurst = c[8] || 0;
    m.rGlint = c[9] == null ? -1 : c[9];
    m.rAn = c[10] || null;
  });
  const b = M.ball;
  b.px = f0.b[0];
  b.py = f0.b[1];
  b.ph = f0.b[2];
  b.x = f1.b[0];
  b.y = f1.b[1];
  b.h = f1.b[2];
  b.rot = f1.b[3];
  b.owner = f1.b[4] >= 0 ? M.ms[f1.b[4]] : null;
  b.vx = b.vy = 0;
}
function throwShape() {
  const rs = M.rs,
    ti = rs.ti,
    dr = dir(ti),
    sg = rs.y < PH / 2 ? 1 : -1;
  const spots = [
    [rs.x - dr * rnd(3, 6), rs.y + sg * rnd(6, 9)],
    [rs.x + dr * rnd(8, 12), rs.y + sg * rnd(2, 4)],
    [rs.x + dr * rnd(-2, 4), rs.y + sg * rnd(11, 15)]
  ];
  const pool = M.ms.filter(m => m.ti === ti && !m.gk && m !== rs.taker);
  for (const sp of spots) {
    sp[0] = clamp(sp[0], 2, PW - 2);
    let best = null,
      bd = 26;
    for (const m of pool) {
      if (rs.offer.has(m)) continue;
      const d = hyp(m.x - sp[0], m.y - sp[1]);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    if (best) rs.offer.set(best, sp);
  }
}
/* Node and the browsers may differ in the last digit of a sine or a power; rounding to single precision every
   step keeps that from growing into a different match */
const steady = (o, ks) => {
  for (const k of ks) o[k] = Math.fround(o[k]);
};
const STEADY_M = ['x', 'y', 'vx', 'vy'],
  STEADY_B = ['x', 'y', 'vx', 'vy', 'h', 'vh'];
function step() {
  steady(M.ball, STEADY_B);
  for (const m of M.ms) {
    steady(m, STEADY_M);
    m.px = m.x;
    m.py = m.y;
  }
  {
    const b = M.ball;
    b.px = b.x;
    b.py = b.y;
    b.ph = b.h;
  }
  if (M.pause > 0) {
    M.pause -= DT;
    if (M.cele) {
      const C = M.cele;
      C.t = (C.t || 0) + DT;
      if (C.t > 1 && !C.said) {
        C.said = 1;
        if (M.celeSay) say(M.celeSay);
      }
      if (C.t > 3.3 && M.moodLdr) {
        say(`${M.moodLdr.p.name} claps his hands and rallies his team-mates.`);
        M.moodLdr = null;
      }
      if (C.t > 2.6 && M.moanSay) {
        say(M.moanSay);
        M.moanSay = null;
      }
      for (const m of M.ms) {
        if (m === C.m) {
          m.tx = C.cx;
          m.ty = C.cy;
          m.spd = 0.9;
          if (C.kind === 'plane') {
            m.tx = C.cx + (m.x < PW / 2 ? 1 : -1) * Math.max(0, 8 - C.t * 2.5);
            m.ty = C.cy + Math.sin(C.t * 3) * 7;
          } else if ((C.kind === 'slide' || C.kind === 'dive') && C.t > 1) {
            m.spd = C.t < 2.2 ? 1 : 0;
          } else if (C.kind === 'flip' || C.kind === 'wheel') {
            if (C.t > 1.3) m.spd = 0.2;
          } else if (CELE_STOP[C.kind] && C.t > CELE_STOP[C.kind]) m.spd = 0;
        } else if (m.ti === C.ti && !m.gk) {
          /* team-mates run to him; on a big goal they pile on top */
          const pile = C.pile && C.t > 2.5;
          m.tx = C.m.x + (m.x > C.m.x ? 1 : -1) * (pile ? 0.5 : 1.5);
          m.ty = C.m.y + (m.y > C.m.y ? 1 : -1) * (pile ? 0.3 : 1);
          m.spd = 0.85;
        } else if (m.gk || m === C.k) {
          m.tx = m.x;
          m.ty = m.y;
          m.spd = 0;
        } else {
          const h = homeSpot(m);
          m.tx = m.x + (h[0] - m.x) * 0.2;
          m.ty = m.y + (h[1] - m.y) * 0.2;
          m.spd = 0.18;
        }
        if (m.ti === C.ti) m.stun = 0;
        move(m);
      }
    }
    if (M.walkOff)
      for (const m of M.ms) {
        m.tx = m.tunX;
        m.ty = m.tunY;
        m.spd = hyp(m.x - m.tunX, m.y - m.tunY) > 3 ? 0.42 : 0;
        move(m);
      }
    if (M.walk)
      for (const m of M.ms) {
        const h = homeSpot(m);
        m.tx = h[0];
        m.ty = h[1];
        m.spd = 0.55;
        move(m);
      }
    if (M.net) {
      phys(M.ball);
      netClamp(M.ball);
    }
    refTick();
    if (M.recTail > 0) {
      M.recTail -= DT;
      rec();
      if (M.recTail <= 0) keepGoalClip();
    }
    if (M.banner) M.banner.t -= DT;
    if (M.pause <= 0 && M.after) {
      const f = M.after;
      M.after = null;
      f();
    }
    return;
  }
  if (M.so) {
    soStep();
    return;
  }
  M.t += DT;
  aiSubs();
  shoutTick();
  const mn = M.t * MPS;
  if (M.half === 1 && mn >= 45 && !M.ball.shot) {
    halftime();
    return;
  }
  if (M.half === 2 && mn >= 90 + M.stop && !M.ball.shot) {
    /* a cup tie has to have a winner */
    if (M.cup && M.score[0] === M.score[1]) startShootout();
    else fulltime();
    return;
  }
  think();
  scanTick();
  if (M.rs || M.hands) restartShape();
  for (const m of M.ms) move(m);
  if (M.rs) rsTick();
  else if (M.dead) deadTick();
  else {
    const o = M.ball.owner;
    if (o && o.cd <= 0 && (o.gk || d2(o, M.ball) < 1.1)) decide(o);
    ballStep();
    contests();
    sparkTick();
    counterTick();
    emit('tick');
  }
  const pt = M.ball.owner ? M.ball.owner.ti : M.ball.last ? M.ball.last.ti : -1;
  if (pt >= 0) M.poss[pt] += DT;
  flavour(pt);
  refTick();
  moodTick();
  rec();
}
function walkOff(txt, then) {
  const b = M.ball;
  Object.assign(b, { vx: 0, vy: 0, vh: 0, h: 0, owner: null, shot: null, recv: null });
  M.rs = null;
  M.dead = null;
  M.hands = null;
  M.cele = null;
  M.banner = { t: 3.4, col: '#e9efe6', txt };
  /* both teams drift towards the tunnel on the near touchline, chatting in little groups */
  for (const m of M.ms) {
    m.tunX = PW / 2 + (m.ti ? 4 : -4) + rnd(-5, 5) + (m.x - PW / 2) * 0.25;
    m.tunY = rnd(-3, 1);
    m.stun = 0;
    m.dive = 0;
  }
  M.walkOff = true;
  refCall('whistle', PW / 2, PH / 2);
  M.pause = 3.6;
  M.after = () => {
    M.walkOff = false;
    then();
  };
}
function halftime() {
  if (!M.htWalked) {
    M.htWalked = true;
    say('Half-time whistle.', '⏱️');
    walkOff('HALF-TIME', halftime);
    return;
  }
  for (const m of M.ms) m.fit = Math.min(100, m.fit + 6);
  M.half = 2;
  if (M.skip) {
    kickoff(1);
    return;
  }
  M.state = 'ht';
  htModal();
}
function htModal() {
  openModal(
    `<h2>Half-time · ${M.score[0]}–${M.score[1]}</h2><p class="note">Have a word in the dressing room. Changes apply for the second half.</p><button id="htSubs" style="margin-bottom:10px">🔁 Substitutions (${subsMax() - M.subs[0]} left)</button><div id="htT">${tacticsHTML(true)}</div><button class="go" id="htGo" style="margin-top:12px">Back out there ▶</button>`
  );
}
function fulltime() {
  if (!M.ftWalked) {
    M.ftWalked = true;
    say('Full-time!', '⏱️');
    walkOff('FULL-TIME', fulltime);
    return;
  }
  M.state = 'ft';
  emit('fulltime');
  cancelAnimationFrame(raf);
  draw();
  const wt = winnerTi(),
    won = [wt === 0, wt === 1],
    lost = [won[1], won[0]];
  /* playing a style on a Saturday makes a team a little more used to it; more if they kept to it all match */
  for (const t of M.teams) {
    const st = t.tactic.style;
    if (t.club && t.club.fam && st in t.club.fam)
      t.club.fam[st] = Math.min(100, t.club.fam[st] + FAM_MATCH + (st === t.style0 ? FAM_KEPT : 0));
  }
  for (const m of M.ms) {
    const p = m.p;
    /* form: goals and results move it, confidence decides how far */
    const gl = M.scorers.filter(x => x.ti === m.ti && x.name === p.name).length,
      perf = gl * 0.35 + (won[m.ti] ? 0.2 : lost[m.ti] ? -0.2 : 0) - (m.gk ? M.score[1 - m.ti] * 0.08 : 0);
    /* the fallen talent: brilliant one week, invisible the next */
    const swing = p.ptype === 'fallen' ? 1.8 * perf + (R() - 0.5) * 0.7 : perf;
    p.form = clamp((p.form || 0) * 0.5 + swing * (1.3 - p.ps.cnf), -1, 1);
    if (m.fit > 72 && has(p, 'engine')) evid(m, 'engine', 1);
  }
  for (const s of M.subOff || []) {
    s.p.fit = Math.round(s.fit);
    s.p.apps++;
  }
  for (const m of M.ms) {
    m.p.fit = Math.round(m.fit);
    m.p.apps++;
    /* match minutes help young players grow */
    if (m.ti === 0) {
      const p = m.p,
        ks = m.gk
          ? ['ref', 'rch', 'hnd']
          : {
              CB: ['tac', 'str'],
              FB: ['pac', 'tac'],
              DM: ['tac', 'pas'],
              CM: ['pas', 'sta'],
              W: ['pac', 'drb'],
              ST: ['sho', 'str']
            }[p.np] || ['pas'];
      for (const k of ks) grow(p, k, 0.18 * GR[p.pot[k]] * ageF(p.age) * (p.age <= 23 ? 1 : 0.4));
    }
  }
  settleInjuries();
  if (M.cup) {
    const o = cupOver();
    learnFromMatch();
    gotyAfterMatch(G.week + 1);
    save();
    ftHTML = ftCupHTML(o);
    openModal(ftHTML);
    return;
  }
  if (M.friendly) {
    if (G.pre > 0) preOver(true);
    else friendlyOver();
    save();
    ftHTML = `<div class="rowl"><span>Full time · Friendly</span><span>${M.score[0] > M.score[1] ? 'A good run-out' : M.score[0] < M.score[1] ? 'Only a friendly...' : 'Honours even'}</span></div>
  ${ftScoreHTML(M.score[0], M.score[1], scorersHTML)}
  ${statsHTML()}${(M.disc2 || []).map(t => `<div class="res">${esc(t)}</div>`).join('')}<button class="go" id="ftGo" style="margin-top:14px">Back to the clubhouse</button>`;
    openModal(ftHTML);
    return;
  }
  const [h, a] = myFixture(),
    gh = M.home === 0 ? M.score[0] : M.score[1],
    ga = M.home === 0 ? M.score[1] : M.score[0];
  const res = [[h, a, gh, ga]];
  record(h, a, gh, ga);
  for (const [x, y] of G.fix[G.week]) {
    if (x === 0 || y === 0) continue;
    autoPick(G.teams[x]);
    autoPick(G.teams[y]);
    const rx = rating(G.teams[x]),
      ry = rating(G.teams[y]);
    const gx = poisson(1.3 * Math.pow(rx / ry, 2.4) * 1.1),
      gy = poisson(1.3 * Math.pow(ry / rx, 2.4));
    record(x, y, gx, gy);
    res.push([x, y, gx, gy]);
  }
  leagueCards(
    (M.cards || []).filter(c => c.id),
    G.fix[G.week].filter(([x, y]) => x && y).flatMap(([x, y]) => [G.teams[x], G.teams[y]])
  );
  const us = M.score[0],
    th = M.score[1],
    w = us > th ? 'win' : us < th ? 'loss' : 'draw';
  G.last = { week: G.week + 1, res };
  G.week++;
  weekOver();
  learnFromMatch();
  gotyAfterMatch();
  M.fin = clubWeek(M.home === 0, us, th, G.teams[h === 0 ? a : h]);
  save();
  const sc = scorersHTML;
  ftHTML = ftLeagueHTML(sc, us, th, w, res);
  openModal(ftHTML);
}
/* the score, then each side's name over its own goals, with a line between them */
function ftScoreHTML(a, b, sc) {
  const side = ti =>
    (sw =>
      `<div class="fts"><div class="ftn">${ti ? '' : sw}${esc(M.teams[ti].name)}${ti ? sw : ''}</div><div class="ftg">${sc(ti)}</div></div>`)(
      `<i style="background:${M.teams[ti].col};border-color:${M.teams[ti].col2}"></i>`
    );
  return `<div class="big">${a} – ${b}</div>${M.so ? `<div class="ftp">${pensTxt(soScore(0), soScore(1))}</div>` : ''}<div class="ftsc">${side(0)}${side(1)}</div>`;
}
function scorersHTML(ti) {
  return (
    M.scorers
      .map((s, i) => [s, i])
      .filter(([s]) => s.ti === ti)
      .map(([s, i]) =>
        s.clip && s.clip.fr.length > 10
          ? `<button class="gl" data-g="${i}" aria-label="Replay goal by ${esc(s.name)}">▶ ${esc(s.name)} ${s.c}${s.pen ? ' (p)' : ''}${s.ast ? ` <small>(${esc(s.ast)})</small>` : ''}</button>`
          : `${esc(s.name)} ${s.c}${s.pen ? ' (p)' : ''}${s.ast ? ` <small>(${esc(s.ast)})</small>` : ''}`
      )
      .join('') || '<span class="none">No goals</span>'
  );
}
function ftLeagueHTML(sc, us, th, w, res) {
  return `<div class="rowl"><span>Full time · Week ${G.week}</span><span>${w === 'win' ? 'Three points!' : w === 'draw' ? 'A point apiece' : 'Beaten this time'}</span></div>
  ${ftScoreHTML(us, th, sc)}
  ${statsHTML()}${M.fin ? `<div class="res">💰 ${M.fin.gate ? `Gate: ${M.fin.att.toLocaleString('en-GB')} fans, +${money(M.fin.gate)}. ` : ''}Wages: −${money(M.fin.w)}. Cash now ${money(G.club.cash)}.${(M.fin.notes || []).map(t => `<br>${esc(t)}`).join('')}</div>` : ''}${(M.disc2 || []).map(t => `<div class="res">${esc(t)}</div>`).join('')}${(M.disc || []).length ? `<h3>Discovered</h3>${M.disc.map(d => `<div class="res">🔎 <b>${pName(d.p)}</b>: ${TRAITS[d.id].flaw ? 'turns out he is a bit of a ' : ''}<b>${TRAITS[d.id].n}</b>. ${TRAITS[d.id].d}</div>`).join('')}` : ''}<h3>Around the league</h3>${resultsList(res)}<button class="go" id="ftGo" style="margin-top:14px">Back to the clubhouse</button>`;
}
const cardsOf = ti =>
  (M.cards || [])
    .filter(c => c.ti === ti)
    .map(c => `<span class="${c.red ? 'crd red' : 'crd'}" title="${esc(c.name)} ${c.c}"></span>`)
    .join('') || '–';
function statsHTML() {
  const pt = M.poss[0] + M.poss[1],
    pp = Math.round((M.poss[0] / pt) * 100);
  const row = (l, a, b) => `<div class="stat"><span>${a}</span><em>${l}</em><span>${b}</span></div>`;
  return (
    row('Possession', pp + '%', 100 - pp + '%') +
    `<div class="bar" style="background:${M.teams[1].col === '#eef3f7' ? '#9fb3c8' : M.teams[1].col}"><i style="width:${pp}%"></i></div>` +
    row('Shots', M.shots[0], M.shots[1]) +
    row('On target', M.ont[0], M.ont[1]) +
    row('Fouls', (M.fouls || [0, 0])[0], (M.fouls || [0, 0])[1]) +
    row('Cards', cardsOf(0), cardsOf(1))
  );
}
function openModal(h) {
  $('#mcard').innerHTML = h;
  $('#modal').classList.add('on');
  const b = $('#mcard .go');
  if (b) b.focus({ preventScroll: true });
  $('#mcard').scrollTop = 0;
  $('#modal').scrollTop = 0;
}

/* ---------- replay viewer after the match: tap a goal on the full-time card ---------- */
let ftHTML = '';
function postReplay(i) {
  const g = M.scorers[i];
  if (!g || !g.clip || M.replay) return;
  $('#modal').classList.remove('on');
  M.replay = {
    fr: g.clip.fr,
    i: 0,
    acc: 0,
    log: g.clip.log || [],
    post: true,
    lbl: `${g.name} ${g.c}`,
    save: {
      msList: M.ms,
      ms: M.ms.map(m => [m.x, m.y, m.px, m.py, m.face, m.stun, m.dive, m.diveDir]),
      b: { ...M.ball },
      banner: M.banner,
      cx: M.cx
    }
  };
  M.ms = g.clip.ms;
  M.banner = null;
  M.cx = null;
  pc.scrollIntoView({ block: 'center', behavior: 'smooth' });
  lastTs = performance.now();
  raf = requestAnimationFrame(frame);
}
function endPostReplay(R_) {
  for (const m of M.ms) m.rf = null;
  M.ms = R_.save.msList;
  R_.save.ms.forEach((v, i) => {
    const m = M.ms[i];
    [m.x, m.y, m.px, m.py, m.face, m.stun, m.dive, m.diveDir] = v;
    m.rf = null;
  });
  Object.assign(M.ball, R_.save.b);
  M.banner = R_.save.banner;
  M.cx = R_.save.cx;
  draw();
  openModal(ftHTML);
}

/* ---------- colour commentary: how the match is going, and who is having a game.
   Cosmetic only: its own dice (RV) and quiet lines, so the engine never notices it ---------- */
function flavour(pt) {
  const F = (M.flav = M.flav || { win: [0, 0], wt: 0, said: {}, next: 0 });
  if (pt >= 0) F.win[pt] += DT;
  if (M.pause > 0 || M.replay || M.t < F.next || M.t - M.lastMsgT < 2.5) return;
  F.next = M.t + 1;
  const min = M.t * MPS,
    once = (key, t, big) => {
      if (F.said[key]) return false;
      F.said[key] = true;
      if (/^(sv|bt|er)/.test(key)) F.form = (F.form || 0) + 1;
      say(t, big, true);
      F.next = M.t + 12;
      return true;
    };
  /* someone is having a game, for better or worse: not too early, and only a few a match */
  if (min > 15 && (F.form || 0) < 3)
    for (const m of M.ms) {
      const n = m.p.name;
      if (
        m.gk &&
        (m.sv || 0) >= 3 &&
        once('sv' + n, vp([`${n} is having a game.`, `${n} is unbeatable today.`]), '🧤')
      )
        return;
      if (
        (m.beat || 0) >= 5 &&
        once(
          'bt' + n,
          Math.abs(m.y - PH / 2) > PH * 0.25
            ? `${n} is running riot down the ${m.y < PH / 2 === (m.ti === 0) ? 'left' : 'right'}.`
            : vp([`${n} is running the show.`, `Nobody can get near ${n}.`]),
          '⭐'
        )
      )
        return;
      if (
        (m.err || 0) >= 4 &&
        once('er' + n, vp([`${n} can't put a foot right today.`, `Not ${n}'s day, this.`]))
      )
        return;
    }
  /* how the match is going: a late reminder, and long spells on the ball, at most every few minutes */
  const diff = Math.abs(M.score[0] - M.score[1]);
  if (
    M.half === 2 &&
    min > 80 &&
    diff <= 1 &&
    once(
      'late',
      vp(["Ten minutes left, and it's all to play for.", 'Into the last ten minutes, and nothing in it.'])
    )
  )
    return;
  if (M.t - F.wt > 4.5 / MPS && min > 5) {
    const [a, b] = F.win,
      tot = a + b;
    F.win = [0, 0];
    F.wt = M.t;
    if (tot > 0) {
      const top = a > b ? 0 : 1,
        share = Math.max(a, b) / tot;
      if (share > 0.7 && RV() < 0.6) {
        const T = M.teams[top].name,
          O = M.teams[1 - top].name;
        say(
          vp([
            `${T} are camped in their half.`,
            `Long spell of possession for ${T}.`,
            `${O} just can't get hold of the ball.`
          ]),
          false,
          true
        );
        F.next = M.t + 12;
      }
    }
  }
}
