/* ---------- the club: money, wages, contracts, the board, fans and pre-season ----------
   All money is in thousands (k). No randomness here touches a match. */
const PRE_WEEKS = 3,
  TICKET = 0.03; /* k per fan */
const money = k =>
  (k < 0 ? '−' : '') +
  (Math.abs(k) >= 1000
    ? `£${(Math.abs(k) / 1000).toFixed(Math.abs(k) >= 10000 ? 0 : 1)}m`
    : `£${Math.round(Math.abs(k))}k`);
const best = p => ovrNP(p, p.np);
/* what a player is worth, and what he earns: both grow steeply with quality */
function value(p) {
  const o = best(p),
    a = p.age <= 21 ? 1.5 : p.age <= 25 ? 1.25 : p.age <= 29 ? 1 : p.age <= 32 ? 0.6 : 0.3;
  return Math.round(Math.pow(Math.max(0, o - 28), 2) * 0.9 * a);
}
/* a veteran from higher up still expects higher-up money */
const fairWage = p =>
  Math.max(1, Math.round((Math.pow(Math.max(0, best(p) - 24), 1.6) / 20) * (p.ptype === 'vet' ? 1.4 : 1)));
const wages = T => T.squad.reduce((a, p) => a + (p.wage || 0), 0);
const rankOf = T => [...G.teams].sort((a, b) => rating(b) - rating(a)).indexOf(T) + 1;
const ord = n => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10] || 'th');

/* the board's aim, in the words a chairman would use */
const TARGET_TXT = {
  1: 'the title',
  2: 'a top-two finish',
  3: 'a top-three finish',
  4: 'a top-half finish',
  6: 'a finish above the bottom two',
  7: 'a finish off the bottom'
};
const targetTxt = t => TARGET_TXT[t] || `${ord(t)} or better`;
/* a new board target and budgets, from how strong the squad is next to the rest: a place of slack in the top half
   (the strongest squad aims for the top two), a fallen giant expected higher and underdogs given more room */
function boardTarget() {
  const T = US(),
    rk = rankOf(T),
    C = G.club;
  const t = clamp(rk + (rk <= 4 ? 1 : 0) + ({ giant: -1, under: 1 }[G.story] || 0), 1, 7);
  C.target = t === 5 ? 6 : t;
  C.budget = Math.round((350 + (8 - C.target) * 90) * (C.mood || 1));
  C.wageCap = Math.round((wages(T) * 1.25) / 5) * 5;
}
/* first time a save sees the club: wages, contracts, cash. Old saves are filled in too */
function clubInit() {
  if (G.board && G.board.wish === 'style') G.board.wish = 'crowd';
  if (G.club) {
    facInit();
    wishT();
    return;
  }
  const fresh = G.week === 0 && G.day === 0 && G.season === 1 && !G.last;
  for (const T of G.teams)
    for (const p of T.squad) {
      if (p.wage == null) p.wage = fairWage(p);
      if (p.con == null) p.con = 1 + Math.floor(hashN(p.id + 'con') * 4);
    }
  G.club = { cash: 2000, fans: 50, cap: 9000, log: [], mood: 1 };
  G.pre = fresh ? PRE_WEEKS : 0;
  facInit();
  boardTarget();
  wishT();
  save();
}
/* ----- the chairman's wish, followed through the season ----- */
function wishT() {
  const C = G.club;
  if (!C.wt || C.wt.s !== G.season) C.wt = { s: G.season, acad: 0, gf: 0, hw: 0, w0: wages(US()) };
  return C.wt;
}
const WISH_NEED = { youth: 15, crowd: 21 };
function wishState() {
  const B = G.board;
  if (!B || !WISHES[B.wish]) return null;
  const wt = wishT(),
    w = wages(US());
  if (B.wish === 'youth')
    return {
      ok: wt.acad >= WISH_NEED.youth,
      prog: `${wt.acad} games for academy lads so far. He hopes for ${WISH_NEED.youth}.`
    };
  if (B.wish === 'crowd')
    return {
      ok: wt.gf >= WISH_NEED.crowd,
      prog: `${wt.gf} league goals and ${wt.hw} home win${wt.hw === 1 ? '' : 's'} so far. He hopes for ${WISH_NEED.crowd} goals.`
    };
  return { ok: w < wt.w0, prog: `Wages ${money(w)} a week. The season started at ${money(wt.w0)}.` };
}
const WISH_SAY = {
  youth: [
    'It was good to see the academy lads get a game. Thank you.',
    "I'd hoped to see more of the academy lads this year."
  ],
  crowd: [
    'The crowd had plenty to shout about this year. Well done.',
    'The fans wanted more goals than that.'
  ],
  books: [
    'The wage bill came down. That helps us a great deal.',
    'The wage bill is still where it was. That worries me.'
  ]
};
/* ----- money trouble: four weeks in the red and the chairman steps in once a season; after that the board sells ----- */
const RED_WEEKS = 4;
function boardDebt(notes) {
  const C = G.club;
  if (C.cash >= 0) {
    C.redWk = 0;
    return;
  }
  C.redWk = (C.redWk || 0) + 1;
  if (C.redWk < RED_WEEKS) return;
  const chair = G.board ? G.board.name : 'The chairman',
    T = US();
  C.redWk = 0;
  if (C.bail !== G.season) {
    C.bail = G.season;
    C.mood = (C.mood || 1) * 0.85;
    const amt = -C.cash + 100;
    book(`${chair} covers the debt`, amt);
    C.bnote = {
      s: G.season,
      t: `${chair} has put in ${money(amt)} of his own money to clear the debt. The board won't forget it, and next season's budget will be smaller.`
    };
  } else if (!T.squad.some(p => p.list)) {
    const p = [...T.squad].sort((a, b) => b.wage - a.wage)[0];
    p.list = true;
    C.mood = (C.mood || 1) * 0.9;
    C.bnote = {
      s: G.season,
      t: `Still in the red. The board has put ${p.name} up for sale. You can take him off the list if you sell someone else instead.`
    };
  } else return;
  notes.push(C.bnote.t);
}
function book(txt, amt) {
  const C = G.club;
  C.cash += amt;
  C.log.unshift({ s: G.season, wk: G.pre > 0 ? `Pre ${PRE_WEEKS - G.pre + 1}` : `Wk ${G.week}`, txt, amt });
  C.log.length = Math.min(C.log.length, 14);
  /* one cash snapshot per week, for the trend on the Club page */
  const h = (C.hist = C.hist || []),
    k = G.season + C.log[0].wk;
  if (h.length && h[h.length - 1].k === k) h[h.length - 1].c = C.cash;
  else h.push({ k, c: C.cash });
  if (h.length > 12) h.shift();
}
/* after a league match: the gate if at home, the wage bill every week, and the fans' mood */
function clubWeek(home, us, them, opp) {
  const C = G.club;
  if (!C) return null;
  const f0 = C.fans;
  C.fans = clamp(C.fans + (us > them ? 5 : us < them ? -4 : 0) + Math.max(0, us - 1), 0, 100);
  let gate = 0,
    att = 0;
  if (home) {
    att = crowd(opp && rankOf(opp) <= 3);
    gate = Math.round(att * TICKET);
    C.att = att;
    book(`Gate: ${att.toLocaleString('en-GB')} fans`, gate);
  }
  const w = wages(US());
  book('Wages', -w);
  /* a goal from one of your own academy lads: the fans love it */
  for (const s of (M && M.scorers) || [])
    if (s.ti === 0 && US().squad.some(p => p.acad && p.name === s.name)) C.sup = Math.round(C.sup * 1.01);
  /* the chairman's wish: goals, home wins and academy lads who played */
  const wt = wishT();
  wt.gf += us;
  if (home && us > them) wt.hw++;
  if (M && M.ms) {
    const on = new Set([...M.ms, ...(M.subOff || [])].filter(m => m.ti === 0).map(m => m.p));
    wt.acad += US().squad.filter(p => p.acad && on.has(p)).length;
  }
  const notes = facWeek(us, them, true);
  boardDebt(notes);
  return { gate, att, w, notes };
}
/* season end: prize money and the board's verdict */
function clubSeasonEnd(pos) {
  const C = G.club;
  if (!C || C.doneS === G.season) return '';
  C.doneS = G.season;
  const prize = 3000 - (pos - 1) * 300;
  if (C.sup) C.sup = Math.round(C.sup * (pos <= 3 ? 1.05 : pos >= 7 ? 0.96 : 1));
  book(`Prize money (${ord(pos)})`, prize);
  const d = pos - C.target,
    ws = wishState();
  const [face, txt, m] =
    d <= -2
      ? ['😄', 'The board are delighted. More money to spend next season.', 1.4]
      : d <= 0
        ? ['🙂', 'The board are pleased: target met.', 1.1]
        : d <= 2
          ? ['😐', 'The board are disappointed. The budget will be tighter.', 0.8]
          : ['😠', 'The board are furious. Expect a much smaller budget.', 0.6];
  C.mood = m * (ws ? (ws.ok ? 1.1 : 0.92) : 1);
  C.verdict = `${face} The aim was ${targetTxt(C.target)}. You finished ${ord(pos)}. ${txt}`;
  const wl = ws && G.board ? `${G.board.name}: "${WISH_SAY[G.board.wish][ws.ok ? 0 : 1]}"` : '';
  save();
  return `<div class="res"><b>Prize money: ${money(prize)}</b><div>${C.verdict}</div>${wl ? `<div>${esc(wl)}</div>` : ''}</div>`;
}
/* the start of a new season: contracts run down, those not renewed leave, a new target */
function clubNewSeason() {
  const C = G.club;
  if (!C) return;
  const T = US(),
    gone = [];
  for (const X of G.teams)
    for (const p of X.squad) {
      p.con = (p.con || 1) - 1;
      if (p.con > 0) continue;
      if (X === T && p.renew !== 'yes') gone.push(p);
      else p.con = X === T ? p.con : 1 + Math.floor(hashN(p.id + G.season) * 3);
    }
  for (const p of T.squad) delete p.renew;
  minutesNewSeason();
  const xi0 = T.squad.slice(0, 11);
  T.squad = T.squad.filter(p => !gone.includes(p));
  C.left = gone.map(nm);
  /* never fewer than 14: the club takes on cheap trialists */
  const lvl = Math.round(rating(T)) - 8,
    used = new Set(T.squad.map(p => p.name));
  while (T.squad.length < 14) {
    const need =
      ['GK', 'DF', 'MF', 'FW'].find(
        r => T.squad.filter(p => p.pos === r).length < { GK: 2, DF: 4, MF: 4, FW: 2 }[r]
      ) || 'MF';
    const p = mkPlayer(need, lvl, used);
    persona(p);
    p.wage = Math.max(1, Math.round(fairWage(p) * 0.7));
    p.con = 1;
    p.num = Math.max(...T.squad.map(q => q.num || 0)) + 1;
    p.trial = true;
    T.squad.push(p);
  }
  keepXI(T, xi0);
  G.pre = PRE_WEEKS;
  boardTarget();
  wishT();
}
/* contract talks: what he asks for a new deal */
function askWage(p) {
  return Math.max(
    1,
    Math.round(fairWage(p) * (1 + 0.25 * p.ps.ego + 0.25 * (p.form || 0)) * (p.trial ? 0.8 : 1))
  );
}
const renewWage = (p, yrs) => Math.round(askWage(p) * (yrs === 3 ? 1.1 : yrs === 1 ? 0.95 : 1));
/* the board's say: not over the wage limit, and in the red not a penny more than he earns now */
function renewBlock(p, yrs) {
  const C = G.club,
    w = renewWage(p, yrs);
  if (unhappy(p)) return 'He wants to play more before he signs anything.';
  if (C.cash < 0 && w > p.wage) return 'In the red: the board only allows his current wage or less.';
  if (wages(US()) - p.wage + w > C.wageCap)
    return `That would take the wages over the limit (${money(C.wageCap)}/wk).`;
  return '';
}
function renew(p, yrs) {
  p.wage = renewWage(p, yrs);
  p.con = yrs + 1;
  p.renew = 'yes';
  p.trial = false;
}

/* ----- pre-season: three weeks of training and a friendly every Saturday ----- */
/* a local side first, then the best of them, then a club from the division above */
function preOpp() {
  extReady();
  if (G.preFr && G.preFr.pre === G.pre && G.preFr.s === G.season) return frTeam(G.preFr);
  const loc = localClubs().sort((a, b) => a[0].lvl - b[0].lvl),
    up = G.ext.map((T, i) => [T, i]).filter(([T]) => T.div === 2),
    from = [loc.slice(0, 4), loc.slice(4), up][PRE_WEEKS - G.pre] || loc,
    [T, x] = from[G.season % from.length];
  autoPick(T, 'fr');
  G.preFr = { pre: G.pre, s: G.season, x };
  return T;
}
function preDay(el) {
  const t = preOpp(),
    lab = t.div ? DIV_N[t.div] : 'A friendly';
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Saturday · Pre-season friendly</span><span>${lab}</span></div>
 <div class="vs">${badgeH(t)}<h2>${esc(t.name)}</h2></div>
 <div class="rowl"><span>Your XI ${rating(US()).toFixed(0)}</span><span>Their XI ${rating(t).toFixed(0)}</span></div>
 <p class="note" style="margin:6px 0">Try new players and formations: it doesn't count. Playing your style here also builds familiarity. Five substitutions allowed.</p>
 ${planBtn(t)}<div class="seg"><button class="go" id="kickP" style="flex:2">Kick off ▶</button><button id="preSkip" style="flex:1">Skip it, rest</button></div>
 ${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
function preOver(played) {
  const T = US();
  if (played) {
    const st = T.tactic.style;
    T.fam[st] = Math.min(100, T.fam[st] + 4);
    book('Friendly gate', 60);
  } else for (const p of T.squad) p.fit = Math.min(100, p.fit + 12);
  book('Wages', -wages(T));
  facWeek(0, 0, false);
  boardDebt([]);
  otherClubsTrain();
  passDays(2);
  G.pre--;
  G.day = 0;
  G.dayLog = [];
  G.wkInj = false;
  save();
}

/* ----- the Club tab ----- */
/* ---------- Today: what needs your attention ---------- */
/* weekly cash snapshots, kept by book() */
function cashTrend() {
  const h = (G.club && G.club.hist) || [],
    d = h
      .slice(-5)
      .map((x, i, a) => (i ? x.c - a[i - 1].c : null))
      .filter(x => x != null),
    perWk = d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
  return { pts: h.map(x => x.c), perWk };
}
function attention() {
  const T = US(),
    C = G.club,
    out = [];
  if (!C) return out;
  const { perWk } = cashTrend();
  if (C.cash < 0) out.push(['bad', '💸', 'In the red: transfers and building are frozen', 'club:money']);
  else if (perWk < 0 && C.cash / -perWk < 10)
    out.push([
      'warn',
      '💸',
      `Cash runs out in about ${Math.max(1, Math.round(C.cash / -perWk))} weeks at this rate`,
      'club:money'
    ]);
  if (!winOpen() && nextWinKey() && !(G.mkt && G.mkt.key === nextWinKey() && G.watch && G.watch.length))
    out.push(['', '🔭', 'The scout has names for the next transfer window', 'club:mkt']);
  const ending = T.squad.filter(p => p.con <= 1 && !p.renew && !p.lastYr);
  if (ending.length && (G.week >= 8 || G.week >= WEEKS))
    out.push([
      'warn',
      '📝',
      `${ending.length} contract${ending.length > 1 ? 's end' : ' ends'} this season: ${ending
        .slice(0, 3)
        .map(p => esc(p.name))
        .join(', ')}${ending.length > 3 ? '…' : ''}`,
      'club:con'
    ]);
  const inj = T.squad.filter(p => p.inj > 0);
  if (inj.length)
    out.push(['bad', '🩹', `Injured: ${inj.map(p => `${esc(p.name)} (${p.inj}d)`).join(', ')}`, 'squad']);
  const ban = T.squad.filter(p => p.ban > 0),
    edge = T.squad.filter(p => p.yc === BAN_YELLOWS - 1 && !(p.ban > 0));
  if (ban.length) out.push(['bad', '🟥', `Suspended: ${ban.map(p => esc(p.name)).join(', ')}`, 'squad']);
  if (edge.length)
    out.push(['warn', '🟨', `One booking from a ban: ${edge.map(p => esc(p.name)).join(', ')}`, 'squad']);
  const cban = ourTie() ? T.squad.filter(p => p.cban > 0) : [];
  if (cban.length)
    out.push(['warn', '🟥', `Misses the next cup tie: ${cban.map(p => esc(p.name)).join(', ')}`, 'squad']);
  const fed = T.squad.filter(unhappy),
    asks = T.squad.filter(p => p.ask && !unhappy(p));
  if (fed.length)
    out.push(['bad', '😠', `Unhappy about sitting out: ${fed.map(p => esc(p.name)).join(', ')}`, 'squad']);
  if (asks.length)
    out.push(['warn', '🙋', `Wants to play more: ${asks.map(p => esc(p.name)).join(', ')}`, 'squad']);
  const bids = (G.offers || []).filter(o => T.squad.some(p => p.id === o.id)).length;
  if (bids) out.push(['ok', '📨', `${bids} bid${bids > 1 ? 's' : ''} for your players`, 'club:mkt']);
  else if (winOpen()) out.push(['ok', '🔁', 'The transfer window is open', 'club:mkt']);
  if (G.youth && !G.youth.done && G.pre > 0) out.push(['ok', '🌱', 'Youth day: meet the academy', 'today']);
  const tired = T.squad.slice(0, 11).filter(p => p.fit < 60).length;
  if (tired >= 3) out.push(['warn', '😮‍💨', `${tired} of your XI are below 60 fitness`, 'squad']);
  return out;
}
function renderAttn() {
  const a = attention();
  $('#attn').innerHTML =
    pointerHTML() +
    (a.length
      ? `<h3 class="sm">Needs attention</h3>${a.map(([c, ic, t, go]) => `<button class="att ${c}" data-go="${go}"><i>${ic}</i><span>${t}</span><em>›</em></button>`).join('')}`
      : '');
}
/* ---------- Club: sub-sections ---------- */
let clubSub = 'over';
const CLUB_SUBS = [
  ['over', 'Overview'],
  ['mkt', 'Transfers'],
  ['league', 'League'],
  ['cup', 'Cup'],
  ['fac', 'Facilities'],
  ['con', 'Contracts'],
  ['money', 'Money']
];
function spark(pts) {
  if (pts.length < 2) return '';
  const lo = Math.min(...pts, 0),
    hi = Math.max(...pts, 1),
    X = i => (i / (pts.length - 1)) * 200,
    Y = v => 36 - ((v - lo) / (hi - lo || 1)) * 32;
  return `<svg class="spark" viewBox="0 0 200 40" preserveAspectRatio="none"><line x1="0" x2="200" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${pts.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/></svg>`;
}
function renderClubTabs() {
  const T = US(),
    bids = (G.offers || []).filter(o => T.squad.some(p => p.id === o.id)).length,
    ending = T.squad.filter(p => p.con <= 1 && !p.renew && !p.lastYr).length,
    badge = { mkt: bids || (winOpen() ? '•' : 0), con: G.week >= 8 ? ending : 0 };
  return `<div class="subtabs">${CLUB_SUBS.map(([k, n]) => `<button data-cs="${k}" aria-pressed="${clubSub === k}">${n}${badge[k] ? `<sup>${badge[k]}</sup>` : ''}</button>`).join('')}</div>`;
}
function clubOverview() {
  const C = G.club,
    B = G.board,
    T = US(),
    w = wages(T),
    { pts, perWk } = cashTrend(),
    runway = perWk < 0 && C.cash > 0 ? Math.round(C.cash / -perWk) : null,
    pos = table().findIndex(x => x.i === 0) + 1,
    b = C.build && FAC.find(f => f.k === C.build.k),
    ending = T.squad.filter(p => p.con <= 1 && !p.renew && !p.lastYr);
  return `${trophyHTML()}${C.cash < 0 ? `<div class="res bad">⚠️ You're in the red. The board has frozen transfers and building work until the club is back above zero.</div>` : ''}
 ${C.left && C.left.length && G.pre > 0 ? `<div class="res">👋 Left when their contracts ran out: ${C.left.map(esc).join(', ')}.</div>` : ''}
 <div class="cashc"><div><span class="lbl">Cash</span><b class="px">${money(C.cash)}</b>
 <small>${pts.length > 1 ? `${perWk >= 0 ? '+' : ''}${money(Math.round(perWk))} a week lately${runway != null ? ` · <span class="${runway < 6 ? 'neg' : ''}">in the red in about ${runway} weeks at this rate</span>` : ''}` : 'The trend shows after a few weeks.'}</small></div>${spark(pts)}</div>
 <div class="clubg">
 <div class="kpi"><span>Wages / week</span><b>${money(w)}</b><div class="bar"><i style="width:${clamp((w / C.wageCap) * 100, 0, 100)}%;${w > C.wageCap ? 'background:var(--bad)' : ''}"></i></div><small>limit ${money(C.wageCap)}${w > C.wageCap ? ' · over!' : ''}</small></div>
 <div class="kpi"><span>Transfer budget</span><b>${money(C.budget)}</b><small>${winOpen() ? 'window open' : 'window closed'}</small></div>
 <div class="kpi"><span>Supporters</span><b>${(C.sup || 0).toLocaleString('en-GB')}</b><small>mood ${C.fans}% · ${esc(groundOf(T))} holds ${capNow().toLocaleString('en-GB')}</small></div>
 <div class="kpi"><span>The board</span><b>${pos && US().row.p ? ord(pos) : '–'}</b><small>Aim: ${targetTxt(C.target)}. ${!US().row.p ? (C.verdict ? esc(C.verdict) : 'No matches yet.') : pos <= C.target ? 'On track.' : 'Below it so far.'}</small></div>
 </div>
 ${B ? `<div class="res">${esc(B.name)}, chairman: "${esc(WISHES[B.wish][1])}"${(ws => (ws ? `<br><small>${esc(ws.prog)}</small>` : ''))(wishState())}</div>` : ''}
 ${C.bnote && C.bnote.s === G.season ? `<div class="res bad">${esc(C.bnote.t)}</div>` : ''}
 ${b ? `<button class="att warn" data-cs="fac"><i>🏗️</i><span>Building ${b.n} level ${fl(b.k) + 1}: ${C.build.left} week${C.build.left > 1 ? 's' : ''} left. ${b.bd}</span><em>›</em></button>` : ''}
 ${ending.length ? `<button class="att warn" data-cs="con"><i>📝</i><span>Last season of contract: ${ending.map(p => esc(p.name)).join(', ')}. Renew them or they leave at season end.</span><em>›</em></button>` : ''}
 <div class="orow" style="margin-top:12px"><button class="opt" data-o="edit">Edit club name, colours and badge</button></div>`;
}
function clubContracts() {
  const T = US(),
    last = T.squad
      .filter(p => !p.lastYr && (p.con <= 1 || p.renew === 'yes'))
      .sort((a, b) => best(b) - best(a)),
    retiring = T.squad.filter(p => p.lastYr);
  return `${
    last.length
      ? `<p class="note">These players are in the last season of their contract. Agree a new deal or they leave when the season ends.</p>${last
          .map(p => {
            const opt = y => {
                const why = renewBlock(p, y);
                return `<button class="opt" data-ren="${p.id}" data-y="${y}"${why ? ` disabled title="${esc(why)}"` : ''}>${y} yr${y > 1 ? 's' : ''} · ${money(renewWage(p, y))}/wk</button>`;
              },
              why = [1, 2, 3].every(y => renewBlock(p, y)) ? renewBlock(p, 1) : '';
            return `<div class="ctr"><span><b>${pName(p)}</b> ${p.np} · age ${p.age} · Ovr ${best(p)} · now ${money(p.wage)}/wk${p.trial ? ' · trialist' : ''}</span>${
              p.renew === 'yes'
                ? `<span class="ok">✓ Signed, ${money(p.wage)}/wk</span>`
                : p.renew === 'no'
                  ? `<span class="no">Leaving <button class="lnk" data-ren="${p.id}" data-y="0">undo</button></span>`
                  : `<span class="cbtn">${opt(1)}${opt(2)}${opt(3)}<button class="opt" data-ren="${p.id}" data-y="-1">Let go</button></span>`
            }${why ? `<small class="neg">${esc(why)}</small>` : ''}</div>`;
          })
          .join('')}`
      : '<p class="note">Nobody is in the last season of his contract.</p>'
  }${retiring.length ? `<p class="note">Retiring when the season ends: ${retiring.map(p => pName(p)).join(', ')}.</p>` : ''}
 <h3>Squad wages</h3><div class="wl">${[...T.squad]
   .sort((a, b) => b.wage - a.wage)
   .map(
     p =>
       `<div class="rowl"><span><b style="color:var(--ink)">${pName(p)}</b> · ${best(p)} · age ${p.age}</span><span>${money(p.wage)}/wk · ${p.con} season${p.con === 1 ? '' : 's'} · value ${money(value(p))}</span></div>`
   )
   .join('')}</div>`;
}
function clubMoney() {
  const C = G.club;
  return `<h3 class="sm">Money in and out</h3>${C.log.length ? C.log.map(l => `<div class="rowl"><span>${l.wk} · ${esc(l.txt)}</span><span style="color:${l.amt < 0 ? 'var(--bad)' : 'var(--good)'}">${l.amt < 0 ? '' : '+'}${money(l.amt)}</span></div>`).join('') : '<p class="note">Nothing yet.</p>'}`;
}
function renderClub() {
  clubInit();
  const body =
    clubSub === 'mkt'
      ? renderTransfers()
      : clubSub === 'league'
        ? renderLeague()
        : clubSub === 'cup'
          ? cupHTML()
          : clubSub === 'fac'
            ? facHTML()
            : clubSub === 'con'
              ? clubContracts()
              : clubSub === 'money'
                ? clubMoney()
                : clubOverview() + gotyHTML(3, 'hub');
  return renderClubTabs() + body;
}
function clubClick(e) {
  const bb = e.target.closest('[data-bld]');
  if (bb) {
    startBuild(bb.dataset.bld);
    renderPanel();
    return true;
  }
  const b = e.target.closest('[data-ren]');
  if (!b) return false;
  const p = US().squad.find(q => q.id === b.dataset.ren),
    y = +b.dataset.y;
  if (!p) return true;
  if (y > 0) {
    if (renewBlock(p, y)) return true;
    renew(p, y);
  } else if (y < 0) p.renew = 'no';
  else delete p.renew;
  save();
  renderPanel();
  return true;
}
