/* ---------- club pages: any club's squad, results and way of playing, and asking about its players ----------
   A club is named by its number: 0-7 our league (G.teams), 8 and up the clubs outside it (G.ext), as in cupT. */
let clubV = null; /* the page that is open: { i: club, id: player looked at } */
const clubNo = T => (G.teams.includes(T) ? G.teams.indexOf(T) : 8 + (G.ext || []).indexOf(T));
const clubBtn = (T, inner) => `<button class="clk" data-clb="${clubNo(T)}">${inner}</button>`;

/* the last five league results of every club */
function logResult(a, b, ga, gb) {
  const put = (T, o, h, f, g) => {
    T.rs = [...(T.rs || []), { o, h, f, g }].slice(-5);
  };
  put(G.teams[a], b, 1, ga, gb);
  put(G.teams[b], a, 0, gb, ga);
}
/* matches we don't see still have scorers: mostly forwards, mostly the good finishers */
function creditGoals(T, n) {
  const xi = T.squad
    .slice(0, 11)
    .map(p => [p, { FW: 5, MF: 2, DF: 0.5, GK: 0 }[p.pos] * Math.pow((p.sho || 1) / 60, 2)]);
  for (; n > 0; n--) {
    let r = RV() * xi.reduce((a, x) => a + x[1], 0);
    const hit = xi.find(x => (r -= x[1]) <= 0 && x[1] > 0);
    if (hit) hit[0].goals = (hit[0].goals || 0) + 1;
  }
}

/* ----- what a club can spend on players this season ----- */
function bankOf(T) {
  if (!T.bank || T.bank.s !== G.season) {
    const one = Math.pow(Math.max(4, T.lvl - 18), 2);
    T.bank = { s: G.season, amt: Math.round(one * (0.9 + 1.1 * hashN(T.name + G.season))) };
  }
  return T.bank;
}
/* does this club have a use for him: 'start', 'cover', or not at all */
function useFor(T, p) {
  if (T.squad.length >= SQ_MAX) return null;
  const n = { GK: 1, DF: 4, MF: 4, FW: 2 }[p.pos],
    line = T.squad
      .filter(q => q.pos === p.pos)
      .map(best)
      .sort((a, b) => b - a),
    v = best(p);
  if (line.length < n || v > line[n - 1] + 1) return 'start';
  return line.length < LINE_MIN[p.pos] + 1 || v > line.at(-1) + 1 ? 'cover' : null;
}
/* the clubs that would bid for him now, and what they'd pay at most */
function buyersFor(p) {
  extReady();
  const out = [];
  [...G.teams, ...G.ext].forEach((T, club) => {
    if (!club) return;
    const use = useFor(T, p),
      amt = bankOf(T).amt;
    if (use && amt >= value(p) * (use === 'start' ? 0.8 : 0.55)) out.push({ club, use, amt });
  });
  return out;
}
const LINE_N = { GK: 'keeper', DF: 'defender', MF: 'midfielder', FW: 'forward' };
const bidWhy = (p, use) =>
  use === 'start'
    ? `They see him in their first eleven.`
    : `They want another ${LINE_N[p.pos]} for the bench.`;

/* ----- asking about a player who isn't on the market ----- */
const mktEntry = id => G.mkt && G.mkt.list.find(e => e.id === id);
function askAbout(i, p) {
  const T = cupT(i);
  if (!winOpen()) return;
  ensureMarket();
  if (mktEntry(p.id)) return;
  const starts = T.squad.indexOf(p) < 11,
    thin = T.squad.filter(q => q.pos === p.pos).length <= LINE_MIN[p.pos],
    h = hashN(p.id + 'ask');
  G.mkt.list.push({
    id: p.id,
    club: i,
    asked: true,
    ask: Math.round(value(p) * (starts ? 1.5 + 0.4 * h : 1.15 + 0.25 * h) * (thin ? 1.1 : 1))
  });
  save();
}
/* regulars at a club in a higher division won't step down */
const wontCome = (i, p) => divOf(i) < 3 && cupT(i).squad.indexOf(p) < 11;

/* ----- players we sold ----- */
const exOf = T => T.squad.filter(p => p.ex);
function exLine(T) {
  const mg = mgrMeets(T),
    p = exOf(T).filter(q => T.squad.indexOf(q) < 11);
  return p.length
    ? `<p class="note" style="margin:0 0 6px">👋 ${p.map(q => `<b>${pName(q)}</b>`).join(' and ')} played for us before. ${p.length > 1 ? 'They start' : 'He starts'} against us this time.</p>${mg}`
    : mg;
}

/* ----- the page ----- */
const posIn = T => table().findIndex(x => x.t === T) + 1;
function clubHead(i, T) {
  const div = divOf(i),
    r = T.row,
    tag = T === champOf() ? 'Champions last season' : T === rivalOf() ? 'Our rivals' : '';
  return `<div class="vs">${badgeH(T)}<div><h2>${esc(T.name)}</h2><small class="mut">${i < 8 ? `${ord(posIn(T))} in ${esc(G.div || DIVISION)}` : DIV_N[div]} · ${esc(groundOf(T))}${tag ? ` · ${tag}` : ''}</small></div></div>
 <p class="note" style="margin:6px 0 8px">${clubLine(T, null)}</p>
 ${mgrLine(T)}<div class="clubg"><div class="kpi"><span>Plays</span><b>${T.tactic.form}</b><small>${STYLES[T.tactic.style].name}</small></div>
 <div class="kpi"><span>Their eleven</span><b>${rating(T).toFixed(0)}</b><small>ours is ${rating(US()).toFixed(0)}</small></div>
 ${r && r.p ? `<div class="kpi"><span>Goals</span><b>${r.gf} – ${r.ga}</b><small>${r.pts} points from ${r.p}</small></div>` : ''}</div>
 ${
   T.rs && T.rs.length
     ? `<div class="frm"><span>Last matches</span>${T.rs
         .map(x => {
           const w = x.f > x.g ? 'W' : x.f < x.g ? 'L' : 'D';
           return `<span class="fr${w}" title="${x.h ? 'Home to' : 'Away at'} ${esc(G.teams[x.o].name)}"><b>${w}</b><small>${x.f}–${x.g}</small></span>`;
         })
         .join('')}</div>`
     : ''
 }`;
}
function clubPageHTML() {
  const { i } = clubV,
    T = cupT(i),
    seen1 = p => seen(p, { club: i }),
    rk = p => ovrRange(p, seen1(p)),
    lines = [
      ['GK', 'Keepers'],
      ['DF', 'Defenders'],
      ['MF', 'Midfielders'],
      ['W', 'Wingers'],
      ['ST', 'Strikers']
    ],
    top = [...T.squad].sort((a, b) => (b.goals || 0) - (a.goals || 0))[0];
  return `${clubHead(i, T)}
 ${top && top.goals ? `<p class="note" style="margin:8px 0 0">Top scorer: <b>${pName(top)}</b>, ${top.goals} goal${top.goals > 1 ? 's' : ''}.</p>` : ''}
 <div class="cpsq">${lines
   .map(
     ([k, n]) =>
       `<section><h3>${n}</h3><div class="cplist">${T.squad
         .filter(p => inGroup(p, k))
         .sort((a, b) => rk(b)[1] - rk(a)[1])
         .map(p => {
           const e = mktEntry(p.id),
             at = T.squad.indexOf(p),
             st = at < 11,
             want = st && slotNP(FORM[T.tactic.form][at]),
             tags = [
               want && want !== p.np ? `<em class="cpt">plays ${want}</em>` : '',
               p.ex ? '<em class="cpt ex">played for us</em>' : '',
               e && winOpen() ? '<em class="cpt">for sale</em>' : '',
               p.inj > 0 ? '<em class="cpt bad">injured</em>' : '',
               i < 8 && p.ban > 0 ? '<em class="cpt bad">suspended</em>' : '',
               (G.watch || []).includes(p.id) ? '<em class="cpt">🔭</em>' : ''
             ].join('');
           return `<button class="cprow${st ? '' : ' cpbn'}" data-cpp="${p.id}"><img src="${sprURL(T, p)}" alt=""><span class="mnm"><b>${pName(p)}</b><small>${p.np} · age ${p.age}${st ? '' : ' · bench'}${tags}</small></span>${p.goals ? `<span class="cpg">⚽ ${p.goals}</span>` : '<span></span>'}<b class="cpr">${rangeTxt(rk(p))}</b></button>`;
         })
         .join('')}</div></section>`
   )
   .join('')}</div>
 <p class="note">Ratings get more precise when your scout watches a player, or when you play against him.</p>
 <button class="go" data-cpx="1" style="margin-top:12px">Close</button>`;
}
function clubPlayerHTML() {
  const { i, id } = clubV,
    T = cupT(i),
    p = T.squad.find(q => q.id === id),
    e = mktEntry(id),
    w = (G.watch || []).includes(id);
  const deal = !winOpen()
    ? `<p class="note">You can ask about him when the transfer window opens, in ${G.week < 6 ? 'week 7' : 'pre-season'}.</p>`
    : wontCome(i, p)
      ? `<p class="note">He plays every week in a higher division. He won't step down to join us.</p>`
      : e
        ? `<p class="note">${e.asked ? (T.squad.indexOf(p) < 11 ? `${esc(T.name)} don't want to lose him, so they're asking a lot.` : `${esc(T.name)} would let him go for the right price.`) : `${esc(T.name)} have put him up for sale.`}</p>`
        : `<button class="opt" data-cpa="1">Ask what he would cost</button>`;
  return `<button class="lnk cpback" data-cpb="1">‹ ${esc(T.name)}</button>
 <div class="cpp"><img src="${sprURL(T, p)}" alt=""><div><h2>${esc(p.first)} ${esc(p.name)}</h2><small class="mut">${NP_NAME[p.np]} · age ${p.age} · ${NATIONS.find(n => n.c === p.nat)?.n || ''} · rating ${rangeTxt(ovrRange(p, seen(p, { club: i })))}${p.goals ? ` · ${p.goals} goal${p.goals > 1 ? 's' : ''}` : ''}</small>
 ${p.ex ? `<p class="note" style="margin:4px 0 0">Played for us until season ${p.ex}.</p>` : ''}</div></div>
 ${e && winOpen() && !wontCome(i, p) ? detailHTML(e, p) : `<div class="mkd">${scoutHTML(p, { club: i })}</div>`}
 ${deal}
 <div class="seg" style="margin-top:8px"><button class="opt${w ? ' on' : ''}" data-cpw="1" aria-pressed="${w}">${w ? '🔭 Being watched · stop' : `🔭 Have him watched (${(G.watch || []).length}/${watchMax()})`}</button></div>
 <button class="go" data-cpx="1" style="margin-top:12px">Close</button>`;
}
function clubPageDraw(keep) {
  const at = $('#mcard').scrollTop;
  /* he has just moved to us: back to the squad */
  if (clubV.id && !cupT(clubV.i).squad.some(q => q.id === clubV.id)) clubV.id = null;
  openModal(clubV.id ? clubPlayerHTML() : clubPageHTML());
  if (keep) $('#mcard').scrollTop = at;
}
function openClub(i) {
  if (!i || !cupT(i)) return;
  clubV = { i, id: null };
  clubPageDraw();
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-clb]');
    if (b) openClub(+b.dataset.clb);
  });
  $('#mcard').addEventListener('click', e => {
    const t = e.target.closest(
      '[data-cpp],[data-cpb],[data-cpx],[data-cpa],[data-cpw],[data-buy],[data-low]'
    );
    if (!t || !clubV) return;
    const d = t.dataset;
    if (d.cpx) {
      clubV = null;
      closeModal();
      renderHub();
      return;
    }
    if (d.cpp) {
      clubV.at = $('#mcard').scrollTop;
      clubV.id = d.cpp;
      clubPageDraw();
      return;
    }
    if (d.cpb) {
      clubV.id = null;
      clubPageDraw();
      $('#mcard').scrollTop = clubV.at || 0;
      return;
    }
    if (d.cpa)
      askAbout(
        clubV.i,
        cupT(clubV.i).squad.find(q => q.id === clubV.id)
      );
    if (d.cpw) {
      const w = (G.watch = G.watch || []);
      if (w.includes(clubV.id)) G.watch = w.filter(x => x !== clubV.id);
      else if (w.length >= watchMax()) toast(`Your scout can watch ${watchMax()} players at a time.`);
      else w.push(clubV.id);
      save();
    }
    if (d.buy || d.low) {
      const p = cupT(clubV.i).squad.find(q => q.id === clubV.id);
      transfersClick(e);
      if (US().squad.includes(p)) toast(`${p.name} has signed for us.`);
    }
    clubPageDraw(true);
  });
}
