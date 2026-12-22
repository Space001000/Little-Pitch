/* ---------- clubs outside our league: they exist from the start, keep their name, colours and level,
   and we meet them in the cup and in friendlies. Their level is their own: it never follows ours ---------- */
const DIV_N = { 1: 'County League One', 2: 'County League Two', 3: 'County League Three', 4: 'Non-league' };
/* name, colours, division, level (our league runs from 44 to 56), and whether they enter the cup */
const EXT_CLUBS = [
  ['Ravensford City', '#3d2c8d', '#e8c547', 1, 67, 1],
  ['Alderwick', '#c1121f', '#101820', 1, 64, 1],
  ['Penhallow Albion', '#0b6e4f', '#f2f2f2', 2, 61, 1],
  ['Thornbury Vale', '#5aa9e6', '#7f1d3a', 2, 59, 1],
  ['Copse Corinthians', '#2a9d8f', '#f4f4f4', 4, 42, 1],
  ['Tannery Town', '#c9a227', '#3b2a10', 4, 40, 1],
  ['Saltworks Athletic', '#f4f1de', '#3d405b', 4, 38, 1],
  ['Old Quarry', '#b9a48a', '#3a2f22', 4, 36, 1],
  ['Bridge Rovers', '#7fb3d5', '#1d2a44', 4, 38, 0],
  ['Millpond Wanderers', '#a3c46b', '#2d3b1a', 4, 35, 0],
  ['Ferry Lane', '#e07a5f', '#283044', 4, 36, 0],
  ["Hatter's End", '#9b5de5', '#f1f1f1', 4, 33, 0]
];
function extReady() {
  if (G.ext) return;
  G.ext = EXT_CLUBS.map(([name, col, col2, div, lvl]) => {
    const style = pick(Object.keys(STYLES)),
      T = {
        name,
        col,
        col2,
        div,
        lvl,
        squad: mkSquad(lvl),
        tactic: { form: pick(Object.keys(FORM)), style, ment: 1 },
        fam: { short: 20, direct: 20, wing: 20, shoot: 20, counter: 20 }
      };
    T.fam[style] = Math.round(35 + lvl * 0.6);
    for (const p of T.squad) persona(p);
    rollTypes(T.squad, lvl, storyOfLvl(lvl));
    autoPick(T);
    return T;
  });
}
/* they only play when we see them, so they always turn up rested */
function extFresh(T) {
  if (!G.ext || !G.ext.includes(T)) return;
  for (const p of T.squad) {
    p.fit = 100;
    p.inj = 0;
  }
}
/* a year on: the oldest stop, younger players of the club's own level take their place */
function extSummer() {
  for (const T of G.ext || []) {
    const used = new Set(T.squad.map(p => p.name));
    T.squad = T.squad.map(p => {
      p.age++;
      p.goals = p.ast = 0;
      if (p.age <= 34) return p;
      const q = mkPlayer(p.pos, T.lvl, used);
      persona(q);
      q.age = ri(19, 24);
      q.num = p.num;
      return q;
    });
    autoPick(T);
  }
}
/* the clubs for a friendly: the local sides */
const localClubs = () => G.ext.map((T, i) => [T, i]).filter(([T]) => T.div === 4);

/* ---------- the County Cup: sixteen clubs, four Wednesdays, an open draw after every round ---------- */
const CUP_N = 'County Cup',
  CUP_WEEKS = [1, 4, 8, 12] /* counted from 0 */,
  CUP_ROUNDS = ['First round', 'Quarter-final', 'Semi-final', 'Final'],
  CUP_PRIZE = [50, 100, 200, 400] /* k for winning each round */,
  CUP_RUNNER = 150,
  CUP_FINAL_GATE = 9000,
  CUP_YELLOWS = 2;
/* clubs in the cup by number: 0-7 our league, 8 and up the clubs outside it */
const cupT = i => (i < 8 ? G.teams[i] : G.ext[i - 8]),
  divOf = i => (i < 8 ? 3 : G.ext[i - 8].div);
function cupDraw(ids) {
  const s = shuffle([...ids]),
    ties = [];
  for (let i = 0; i < s.length; i += 2) {
    const [a, b] = [s[i], s[i + 1]];
    /* the smaller club plays at home; between equals the draw decides */
    ties.push(divOf(b) > divOf(a) ? { h: b, a } : { h: a, a: b });
  }
  return ties;
}
function cupReady() {
  extReady();
  if (G.cup && G.cup.s === G.season) return;
  const early = G.pre > 0 || G.week < CUP_WEEKS[0] || (G.week === CUP_WEEKS[0] && G.day === 0);
  /* a save from before the cup existed, already past the first round: it starts next season */
  G.cup = early
    ? {
        s: G.season,
        r: 0,
        ties: [cupDraw([...[...Array(8).keys()], ...EXT_CLUBS.flatMap((c, i) => (c[5] ? [i + 8] : []))])]
      }
    : { s: G.season, off: true };
  G.cup.past = G.cup.past || G.cupPast || [];
  G.cupPast = G.cup.past;
}
const cupOn = () => !!(G.cup && !G.cup.off && G.cup.s === G.season && G.cup.win == null);
const cupTies = () => G.cup.ties[G.cup.r];
/* our tie in the round to come, while we're still in it */
const ourTie = () => (cupOn() && cupTies().find(t => t.w == null && (t.h === 0 || t.a === 0))) || null;
const tieOpp = t => cupT(t.h === 0 ? t.a : t.h);
const cupFinal = () => G.cup.r === CUP_ROUNDS.length - 1;
const cupWeek = () => cupOn() && !(G.pre > 0) && G.week === CUP_WEEKS[G.cup.r];
const cupToday = () => cupWeek() && G.day === 1 && !!ourTie();
/* 0 home, 1 away, for our team; the final is on neutral ground */
const tieHome = t => (t.h === 0 ? 0 : 1);
const venue = t => (cupFinal() ? 'Neutral ground' : t.h === 0 ? 'Home' : 'Away');
const cupGround = t => (cupFinal() ? 'the County Ground' : groundOf(cupT(t.h)));
/* a tie between two other clubs, from their strength; level after ninety minutes means penalties */
function cupQuick(t) {
  const [H, A] = [cupT(t.h), cupT(t.a)];
  for (const T of [H, A]) {
    extFresh(T);
    if (T !== US()) autoPick(T, 'cup');
  }
  const rx = rating(H),
    ry = rating(A);
  t.gh = poisson(1.3 * Math.pow(rx / ry, 2.4) * (cupFinal() ? 1 : 1.1));
  t.ga = poisson(1.3 * Math.pow(ry / rx, 2.4));
  if (t.gh === t.ga) {
    t.ph = t.pa = 0;
    for (let n = 1; ; n++) {
      if (R() < 0.76) t.ph++;
      if (R() < 0.76) t.pa++;
      if (n >= 5 && t.ph !== t.pa) break;
    }
  }
  tieWinner(t);
}
function tieWinner(t) {
  t.w = t.gh !== t.ga ? (t.gh > t.ga ? t.h : t.a) : t.ph > t.pa ? t.h : t.a;
}
/* Wednesday is over: the other ties are played and the next round is drawn */
function cupWed() {
  if (!cupWeek()) return;
  const C = G.cup,
    ties = cupTies();
  for (const t of ties) {
    if (t.w == null) cupQuick(t);
    /* a midweek match is in the legs of the league clubs who played */
    for (const i of [t.h, t.a])
      if (i > 0 && i < 8) for (const p of cupT(i).squad.slice(0, 11)) p.fit = Math.max(25, p.fit - 12);
  }
  const left = ties.map(t => t.w);
  if (left.length === 1) {
    C.win = left[0];
    C.past.push({ s: G.season, n: cupT(C.win).name, me: C.win === 0 });
    return;
  }
  C.ties.push(cupDraw(left));
  C.r++;
}
/* our tie is over: money, bookings, morale, then the rest of the round */
function cupOver() {
  const t = ourTie(),
    r = G.cup.r,
    fin = cupFinal(),
    home = tieHome(t) === 0,
    won = winnerTi() === 0,
    [us, th] = M.score,
    out = { r, won, fin, money: [] };
  t.gh = home ? us : th;
  t.ga = home ? th : us;
  if (M.so) {
    t.ph = soScore(home ? 0 : 1);
    t.pa = soScore(home ? 1 : 0);
  }
  tieWinner(t);
  const pay = (txt, k) => {
    book(txt, k);
    out.money.push(`${txt}: +${money(k)}`);
  };
  if (fin) pay('Cup final, our share of the gate', Math.round((CUP_FINAL_GATE * TICKET) / 2));
  else if (home) {
    const att = crowd(divOf(t.a) < 3);
    G.club.att = att;
    pay(`Cup gate, ${att.toLocaleString('en-GB')} fans`, Math.round(att * TICKET));
  }
  if (won) pay(fin ? 'Cup winners' : `Cup prize, ${CUP_ROUNDS[r].toLowerCase()}`, CUP_PRIZE[r]);
  else if (fin) pay('Cup runners-up', CUP_RUNNER);
  G.club.fans = clamp(G.club.fans + (won ? (fin ? 12 : 4) : -1), 0, 100);
  for (const p of US().squad) p.form = clamp((p.form || 0) + (won ? (fin ? 0.25 : 0.08) : -0.04), -1, 1);
  /* cup bookings have their own count: whoever was banned has now sat out a tie */
  for (const p of US().squad) if (p.cban > 0) p.cban--;
  const cards = (M.cards || []).filter(c => c.ti === 0 && c.id),
    reds = new Set(cards.filter(c => c.red).map(c => c.id));
  if (won && !fin)
    for (const c of cards)
      if (c.red || !reds.has(c.id))
        cupBooked(
          US().squad.find(p => p.id === c.id),
          c.red,
          c.straight
        );
  otherClubsTrain();
  cupWed();
  passDays(2);
  const pens = M.so ? ` after penalties, ${soScore(0)}–${soScore(1)}` : '';
  G.dayLog = (G.dayLog || []).concat([
    {
      day: 'Wednesday',
      title: `Cup ${us}–${th}`,
      pops: [],
      notes: [
        won
          ? fin
            ? `The ${CUP_N} is ours${pens}.`
            : `Through to the ${CUP_ROUNDS[r + 1].toLowerCase()}${pens}.`
          : `Out of the cup, beaten by ${esc(tieOpp(t).name)}${pens}.`
      ]
    }
  ]);
  G.day = 2;
  return out;
}
function cupBooked(p, red, straight) {
  if (!p) return;
  const D = (M.disc2 = M.disc2 || []);
  if (red) {
    p.cban = (p.cban || 0) + (straight ? BAN_STRAIGHT : BAN_RED);
    D.push(`🟥 ${nm(p)} is suspended for the next ${p.cban > 1 ? `${p.cban} cup ties` : 'cup tie'}.`);
    return;
  }
  p.cyc = (p.cyc || 0) + 1;
  if (p.cyc >= CUP_YELLOWS) {
    p.cyc = 0;
    p.cban = (p.cban || 0) + 1;
    D.push(`🟨 That's a second cup booking for ${nm(p)}. He misses the next round.`);
  }
}
function startCup() {
  const t = ourTie();
  if (t) startMatch(tieOpp(t), { r: G.cup.r, final: cupFinal(), home: tieHome(t) });
}

/* ----- on the screens ----- */
const pensTxt = (a, b) => `(${a} – ${b} on penalties)`;
/* Today, Wednesday: the tie */
function cupDay(el) {
  const t = ourTie(),
    o = tieOpp(t),
    i = t.h === 0 ? t.a : t.h;
  autoPick(o, 'cup');
  const ru = rating(US()),
    ro = rating(o),
    ban = US().squad.filter(p => p.cban > 0);
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Wednesday · ${CUP_N}, ${CUP_ROUNDS[G.cup.r].toLowerCase()}</span><span>${venue(t)}</span></div>
 <div class="vs">${clubBtn(o, `${badgeH(o)}<h2>${esc(o.name)}</h2><i>›</i>`)}</div>
 <div class="rowl"><span>${DIV_N[divOf(i)]} · ${o.tactic.form}, ${STYLES[o.tactic.style].name}</span></div>
 <p class="note" style="margin:0 0 6px">At ${esc(cupGround(t))}. ${clubLine(o, null)} If it's level after ninety minutes it goes to penalties.</p>${exLine(o)}
 ${ban.length ? `<p class="note" style="margin:0 0 6px">🟥 Suspended for this tie: ${ban.map(p => pName(p)).join(', ')}.</p>` : ''}
 <div class="rowl"><span>Your XI</span><span>${ru.toFixed(0)}</span></div><div class="bar"><i style="width:${ru}%"></i></div>
 <div class="rowl"><span>Their XI</span><span>${ro.toFixed(0)}</span></div><div class="bar"><i style="width:${ro}%;background:${o.col === '#eef3f7' ? '#9fb3c8' : o.col}"></i></div>
 <button class="go" id="kickC">Kick off ▶</button>${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
/* the other days: one line about the tie to come */
function cupLine() {
  const t = ourTie();
  if (!t || (G.week === CUP_WEEKS[G.cup.r] && G.day > 1)) return '';
  const wk = CUP_WEEKS[G.cup.r];
  return `<button class="att" data-go="club:cup"><i>🏆</i><span>${CUP_N}, ${CUP_ROUNDS[G.cup.r].toLowerCase()}: ${esc(tieOpp(t).name)}, ${venue(t).toLowerCase()}, ${!(G.pre > 0) && wk === G.week ? 'this Wednesday' : `Wednesday of week ${wk + 1}`}</span><em>›</em></button>`;
}
function tieRow(t, link) {
  const side = (i, right) => {
    const T = cupT(i),
      won = t.w === i,
      nmH = `<span class="ctn"><b>${i && link === true ? clubBtn(T, esc(T.name)) : esc(T.name)}</b><small>${divOf(i) === 3 ? 'Our league' : DIV_N[divOf(i)]}</small></span>`;
    return `<span class="cts${right ? ' r' : ''}${t.w != null && !won ? ' out' : ''}${i === 0 ? ' me' : ''}">${right ? nmH + badgeH(T, 'badge sm') : badgeH(T, 'badge sm') + nmH}</span>`;
  };
  return `<div class="ctie">${side(t.h)}<span class="ctg">${t.w == null ? 'v' : `${t.gh} – ${t.ga}${t.ph != null ? `<small>${t.ph}–${t.pa} pens</small>` : ''}`}</span>${side(t.a, 1)}</div>`;
}
function cupHTML() {
  const C = G.cup,
    past = (C.past || []).slice().reverse(),
    pastH = past.length
      ? `<h3>Past winners</h3>${past.map(x => `<div class="rowl"><span>Season ${x.s}</span><span>${x.me ? '🏆 ' : ''}${esc(x.n)}</span></div>`).join('')}`
      : '';
  if (C.off)
    return `<p class="note">The first round was played before you took over. The ${CUP_N} starts again next season.</p>${pastH}`;
  const mine = ourTie(),
    lead =
      C.win != null
        ? `${C.win === 0 ? '🏆 We won' : `${esc(cupT(C.win).name)} won`} the ${CUP_N}.`
        : mine
          ? `We're in the ${CUP_ROUNDS[C.r].toLowerCase()}.`
          : "We're out of the cup this season.";
  return `<p class="note">${lead} Sixteen clubs from across the county, and the smaller club plays at home.</p>
 ${C.ties
   .map(
     (ts, r) =>
       `<h3>${CUP_ROUNDS[r]} <small class="mut">week ${CUP_WEEKS[r] + 1}</small></h3>${ts.map(t => tieRow(t, true)).join('')}`
   )
   .reverse()
   .join('')}${pastH}`;
}
/* the trophies on the club page, once there are any */
function trophyHTML() {
  const cups = ((G.cup && G.cup.past) || []).filter(x => x.me).map(x => x.s),
    lgs = G.history.filter(h => h.pos === 1).map(h => h.s),
    row = (n, a) => (a.length ? `<div class="res">🏆 <b>${n}</b> · season ${a.join(', ')}</div>` : '');
  const h = row(CUP_N, cups) + row('League title', lgs);
  return h && `<div style="margin-bottom:10px">${h}</div>`;
}
function ftCupHTML(o) {
  const nxt = o.won && !o.fin && ourTie();
  return `<div class="rowl"><span>Full time · ${CUP_N}, ${CUP_ROUNDS[o.r].toLowerCase()}</span><span>${o.won ? (o.fin ? 'Cup winners!' : 'Through!') : o.fin ? 'Beaten in the final' : 'Out of the cup'}</span></div>
  ${ftScoreHTML(M.score[0], M.score[1], scorersHTML)}
  ${statsHTML()}
  ${o.won && o.fin ? `<div class="res">🏆 ${esc(US().name)} have won the ${CUP_N}. The trophy goes in the cabinet on the club page.</div>` : ''}
  ${nxt ? `<div class="res">Next: ${CUP_ROUNDS[G.cup.r].toLowerCase()} against <b>${esc(tieOpp(nxt).name)}</b> (${DIV_N[divOf(nxt.h === 0 ? nxt.a : nxt.h)]}), ${venue(nxt).toLowerCase()}, in week ${CUP_WEEKS[G.cup.r] + 1}.</div>` : ''}
  ${o.money.length ? `<div class="res">💰 ${o.money.join('<br>')}</div>` : ''}${grewHTML()}${(M.disc2 || []).map(t => `<div class="res">${esc(t)}</div>`).join('')}
  ${o.fin ? '' : `<h3>${CUP_ROUNDS[o.r]}</h3>${G.cup.ties[o.r].map(tieRow).join('')}`}<button class="go" id="ftGo" style="margin-top:14px">Back to the clubhouse</button>`;
}
