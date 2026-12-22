/* ---------- goal of the season: every goal in your matches gets a score; the best are kept with a replay ---------- */
const KIND_N = {
  curl: 'curler',
  chip: 'chip',
  head: 'header',
  blast: 'strike',
  placed: 'finish',
  tap: 'tap-in'
};
/* how good a goal was: distance, the kind of finish, a moment of magic, a direct free kick, a late equaliser or winner */
function goalScore(s) {
  if (s.og) return { gs: -9, desc: 'own goal' };
  const D = s.D || 12,
    diff = M.score[s.ti] - M.score[1 - s.ti],
    late = M.half === 2 && M.t * MPS > 75 && (diff === 0 || diff === 1);
  let gs =
    clamp((D - 10) / 18, 0, 1) * 4 +
    ({ chip: 2, curl: 1.5, head: 1, blast: 0.5, placed: 0.5, tap: -1 }[s.kind] || 0) +
    (s.spark ? 2 : 0) +
    (s.fk ? 2.5 : 0) +
    (late ? 1 : 0);
  const d = `${Math.round(D)} m ${s.fk ? 'free kick' : s.pen ? 'penalty' : KIND_N[s.kind] || 'finish'}${s.spark ? ', a moment of magic' : ''}${late ? ', late on' : ''}`;
  return { gs: +gs.toFixed(2), desc: d };
}
/* a clip small enough to keep in the save: every other frame, positions to 10 cm */
const r1 = v => Math.round(v * 10) / 10,
  r2 = v => Math.round(v * 100) / 100;
function packClip(clip) {
  return {
    k: 2,
    fr: clip.fr
      .filter((_, i) => i % 2 === 0)
      .map(f => ({
        m: f.m.map(a => [
          r1(a[0]),
          r1(a[1]),
          a[2],
          a[3] > 0 ? 1 : 0,
          r2(a[4]),
          a[5],
          a[6],
          a[7] ? [typeof a[7][0] === 'number' ? r2(a[7][0]) : a[7][0], a[7][1]] : 0,
          a[8] || 0,
          r2(a[9] == null ? -1 : a[9]),
          a[10]
            ? [typeof a[10][0] === 'number' ? r2(a[10][0]) : a[10][0], a[10][1], a[10][2], a[10][3] || 0]
            : 0
        ]),
        b: [r1(f.b[0]), r1(f.b[1]), r2(f.b[2]), r1(f.b[3]), f.b[4]],
        c: f.c == null ? -1 : f.c,
        l: f.l
      })),
    log: clip.log || [],
    ms: clip.ms.map(m => ({
      ti: m.ti,
      gk: !!m.gk,
      cap: !!m.cap,
      p: {
        id: m.p.id,
        name: m.p.name,
        first: m.p.first,
        hs: m.p.hs,
        beard: m.p.beard,
        fh: m.p.fh,
        grey: greying(m.p),
        build: m.p.build,
        tall: m.p.tall,
        skin: m.p.skin,
        hair: m.p.hair
      }
    }))
  };
}
/* at full time: the goals of this match go in the running list; the top five keep their replay */
function gotyAfterMatch(wk = G.week) {
  if (!G || !M) return;
  const g = (G.goty = G.goty || { s: G.season, list: [], past: [] });
  if (g.s !== G.season) {
    g.s = G.season;
    g.list = [];
  }
  for (const s of M.scorers) {
    if (!(s.gs > 0)) continue;
    const e = {
      gs: s.gs,
      desc: s.desc,
      name: s.name,
      pid: s.pid,
      club: M.teams[s.ti].name,
      opp: M.teams[1 - s.ti].name,
      mine: s.ti === 0,
      wk,
      se: G.season,
      teams: M.teams.map(T => ({ col: T.col, col2: T.col2, name: T.name })),
      clip: s.clip && s.clip.fr.length > 10 ? packClip(s.clip) : null
    };
    g.list.push(e);
    /* his best goal goes on his player card */
    const p = s.p;
    if (p && (!p.best || e.gs > p.best.gs))
      p.best = { gs: e.gs, desc: e.desc, opp: e.opp, wk: e.wk, se: e.se };
  }
  g.list.sort((a, b) => b.gs - a.gs);
  g.list = g.list.slice(0, 8);
  g.list.forEach((e, i) => {
    if (i >= 5) e.clip = null;
  });
}
/* a new season: last season's winner is kept, with its replay */
function gotyNewSeason(prevSeason) {
  const g = G.goty;
  if (!g || !g.list.length) return;
  g.past = g.past || [];
  g.past.unshift({ ...g.list[0], se: prevSeason });
  g.past = g.past.slice(0, 5);
  g.s = G.season;
  g.list = [];
}
function gotyHTML(n, back) {
  const g = G.goty,
    L = g && g.s === G.season ? g.list.slice(0, n) : [];
  if (!L.length) return '';
  return `<h3>⚽ Goals of the season${n < 5 ? ' so far' : ''}</h3>${L.map(
    (e, i) =>
      `<div class="res">${i + 1}. <b>${esc(e.name)}</b>${e.mine ? '' : ` (${esc(e.club)})`}: ${esc(e.desc)} v ${esc(e.opp)}, week ${e.wk}${e.clip ? ` <button class="gl" data-goty="${i}" data-back="${back}">▶ Watch</button>` : ''}</div>`
  ).join('')}`;
}
let gotyBack = '';
function gotyPlay(i, back) {
  const e = G.goty && G.goty.list[i];
  if (!e || !e.clip || (M && M.replay)) return;
  const C = e.clip,
    ms = C.ms.map(q => ({
      ...q,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      face: 1,
      stun: 0,
      ph: 0,
      sl: [0, 0, q.gk ? 'GK' : 'MF']
    }));
  gotyBack = back === 'season' ? $('#mcard').innerHTML : '';
  closeModal();
  M = {
    teams: e.teams.map(T => ({ ...T, tactic: { style: 'short', ment: 1 } })),
    ms,
    ball: { x: PW / 2, y: PH / 2, h: 0, vx: 0, vy: 0, rot: 0 },
    score: [0, 0],
    subs: [99, 99],
    poss: [1, 1],
    shots: [0, 0],
    ont: [0, 0],
    fouls: [0, 0],
    cards: [],
    state: 'replay',
    half: 1,
    t: 0,
    pause: 0,
    log: [],
    scorers: [],
    replay: {
      fr: C.fr,
      i: 0,
      acc: 0,
      dt: DT * (C.k || 1),
      log: C.log || [],
      post: true,
      goty: true,
      who: e.name,
      lbl: `${e.name}: ${e.desc}`,
      save: {}
    }
  };
  $('#hub').style.display = 'none';
  $('#match').style.display = 'block';
  $('#match').classList.add('goty');
  lastTs = performance.now();
  raf = requestAnimationFrame(frame);
}
function gotyEnd() {
  M = null;
  $('#match').classList.remove('goty');
  $('#match').style.display = 'none';
  $('#hub').style.display = 'block';
  renderHub();
  if (gotyBack) openModal(gotyBack);
}
