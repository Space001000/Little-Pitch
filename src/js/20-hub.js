/* ---------- hub preview ---------- */
const prev = $('#prev');
let prevPh = 0;
function drawPrev() {
  const L = lowres(prev);
  if (!L.W) return;
  const { LW, LH, c } = L;
  const ppm = Math.min(LW / (PW + 4), LH / ((PH + 6) * VY)),
    pt = makePitch(ppm),
    ox = Math.round(LW / 2 - (PW / 2 + MG) * ppm),
    oy = Math.round(LH / 2 - (PH / 2 + MG) * ppm * VY) + 3;
  c.fillStyle = '#3e9447';
  c.fillRect(0, 0, LW, LH);
  c.drawImage(pt, ox, oy);
  const X = x => ox + Math.round((x + MG) * ppm),
    Y = y => oy + Math.round((y + MG) * ppm * VY);
  drawGoal(c, 0, ppm, X, Y);
  drawGoal(c, 1, ppm, X, Y);
  const T = US(),
    sl = FORM[T.tactic.form];
  prevPh += 0.04;
  const xs = T.squad
    .slice(0, 11)
    .map((p, i) => ({ p, i, x: X(sl[i][0] * 1.25 * PW), y: Y(sl[i][1] * PH) }))
    .sort((a, b) => a.y - b.y);
  for (const o of xs) {
    const gk = sl[o.i][2] === 'GK';
    drawGuy(
      c,
      sprite(o.p, kitOf(T, gk ? { gk: 1, ti: 0 } : null), Math.sin(prevPh * 2 + o.i) > 0.85 ? 'c0' : 'i'),
      o.x,
      o.y - (Math.sin(prevPh + o.i) > 0.6 ? 1 : 0),
      1,
      false
    );
  }
  const dc = blit(prev, L);
  for (const o of xs)
    pxText(
      dc,
      o.p.name,
      o.x * L.k,
      (o.y + 6) * L.k + 12 * L.d,
      Math.round(11 * L.d),
      'rgba(14,32,26,.78)',
      '#fff'
    );
}
const roPrev = new ResizeObserver(drawPrev);
roPrev.observe(prev);
/* ---------- hub UI ---------- */
let tab = 'squad',
  sel = null;
function renderTop() {
  const r = US().row;
  $('#chipSeason').textContent = `Season ${G.season}`;
  $('#chipWeek').textContent =
    G.pre > 0
      ? `Pre-season ${PRE_WEEKS - G.pre + 1} of ${PRE_WEEKS}`
      : G.week < WEEKS
        ? `Week ${G.week + 1} of ${WEEKS}`
        : 'Season over';
  $('#chipRec').textContent = `${r.w}W ${r.d}D ${r.l}L`;
  const nOff = (G.offers || []).filter(o => US().squad.some(p => p.id === o.id)).length,
    tb = document.querySelector('#tabs [data-t="mkt"]');
  if (tb)
    tb.textContent = `Transfers${nOff ? ` (${nOff} bid${nOff > 1 ? 's' : ''})` : winOpen() ? ' · open' : ''}`;
}
function renderNext() {
  const el = $('#next');
  if (G.pre > 0) {
    if (youthToday()) youthDay(el);
    else if (G.day < 2) renderDay(el);
    else preDay(el);
    return;
  }
  if (G.week < WEEKS && G.day === 1 && frToday()) {
    friendlyDay(el);
    return;
  }
  if (G.week < WEEKS && G.day < 2) {
    renderDay(el);
    return;
  }
  if (G.week >= WEEKS) {
    el.innerHTML = `<h2>Season complete</h2><p>See the final table under League.</p><button class="go" id="newSeason">Start season ${G.season + 1}</button>`;
    return;
  }
  const [h, a] = myFixture(),
    opp = G.teams[h === 0 ? a : h];
  autoPick(opp);
  const ro = rating(opp),
    ru = rating(US());
  const pos = table().findIndex(x => x.i !== 0 && x.t === opp) + 1;
  const inj = US().squad.filter(p => p.inj > 0).length;
  el.innerHTML = `${weekStrip()}<div class="rowl"><span>Saturday · ${h === 0 ? `Home · about ${crowd(rankOf(opp) <= 3).toLocaleString('en-GB')} fans expected` : 'Away'}</span><span>${inj ? `🩹 ${inj} injured` : ''}</span></div>
 <div class="vs"><svg class="badge" viewBox="0 0 30 34"><path d="M15 1 28 5v11c0 9-6 14-13 17C8 30 2 25 2 16V5z" fill="${opp.col2}"/><path d="M15 4 25 7v9c0 7-4.5 11-10 13.6C9.5 27 5 23 5 16V7z" fill="${opp.col}"/></svg><h2>${esc(opp.name)}</h2></div>
 <div class="rowl"><span>${pos}${['th', 'st', 'nd', 'rd'][pos] || 'th'} in the table · ${opp.tactic.form}, ${STYLES[opp.tactic.style].name}</span></div>
 <div class="rowl"><span>Your XI</span><span>${ru.toFixed(0)}</span></div><div class="bar"><i style="width:${ru}%"></i></div>
 <div class="rowl"><span>Their XI</span><span>${ro.toFixed(0)}</span></div><div class="bar"><i style="width:${ro}%;background:${opp.col === '#eef3f7' ? '#9fb3c8' : opp.col}"></i></div>
 <div class="rowl"><span>Plan: ${US().tactic.form}, ${STYLES[US().tactic.style].name}</span><span>Familiarity ${Math.round(US().fam[US().tactic.style])}</span></div>
 <button class="go" id="kick">Kick off ▶</button>${dayResultHTML((G.dayLog || [])[G.day - 1])}`;
}
const fitCol = f => (f > 75 ? '#2fb35a' : f > 50 ? '#e9b42d' : '#e2574c');
function renderSquad() {
  const T = US(),
    sl = FORM[T.tactic.form];
  return `<p class="note">Your first eleven line up in the slots below. Tap one player, then another, to swap them. Next to each name is his natural position: grey when he plays it, amber when he is near it, red when he is out of position (he plays a bit worse there).</p>
 <div class="seg" style="margin-bottom:10px"><button id="auto">Auto-pick best XI</button></div>
 <div class="scroll"><table><thead><tr><th>Slot</th><th>#</th><th>Player</th><th>Age</th><th>Ovr</th><th>PAC</th><th>SHO</th><th>PAS</th><th>TAC</th><th>DRB</th><th>STR</th><th>STA</th><th>GK</th><th>Fitness</th><th>Goals</th></tr></thead><tbody>
 ${T.squad
   .map((p, i) => {
     const r = i < 11 ? sl[i][2] : null,
       nf = i < 11 ? npFit(p.np, sl[i]) : 1;
     return `<tr class="pick${sel === i ? ' sel' : ''}${i === 11 ? ' benchgap' : ''}" data-i="${i}" tabindex="0"><td><span class="role ${r || 'BN'}">${r || 'SUB'}</span></td><td>${p.num}</td><td><button class="info" data-card="${i}" aria-label="Player card for ${esc(p.name)}">i</button> ${esc(p.first[0])}. ${esc(p.name)}${p.inj > 0 ? ` <span class="injb" title="Injured: out for ${p.inj} more days">🩹${p.inj}d</span>` : ''} <span class="${nf === 0 ? 'oop' : ''}" title="${NP_NAME[p.np]}${nf === 0 ? ', out of position' : nf === 0.5 ? ', near his position' : ''}" style="font-size:12px;color:${nf === 0 ? '' : nf === 0.5 ? '#e9b42d' : 'var(--mute)'}">${p.np}</span>${(
       p.tr || []
     )
       .filter(t => t.found)
       .map(
         t =>
           `<span class="tb${TRAITS[t.id].flaw ? ' fl' : ''}" title="${TRAITS[t.id].n}">${TRAITS[t.id].flaw ? '⚠' : '★'}</span>`
       )
       .join(
         ''
       )}</td><td>${p.age}</td><td><b>${ovr(p, r || p.pos)}</b></td><td>${p.pac}</td><td>${p.sho}</td><td>${p.pas}</td><td>${p.tac}</td><td>${p.drb}</td><td>${p.str}</td><td>${p.sta}</td><td>${p.gk}</td><td><span class="fit"><i style="width:${p.fit}%;background:${fitCol(p.fit)}"></i></span> ${Math.round(p.fit)}</td><td>${p.goals}</td></tr>`;
   })
   .join('')}
 </tbody></table></div>`;
}
function renderTrain() {
  const T = US(),
    plan = trainPlan(T),
    pfSel = (x, i) => {
      const gk = x && T.squad.some(p => p.id === x.id && p.pos === 'GK');
      const pl = `<select data-pfp="${i}" aria-label="Personal focus player ${i + 1}"><option value="">Nobody</option>${T.squad
        .map(
          p =>
            `<option value="${p.id}"${x && x.id === p.id ? ' selected' : ''}>${esc(p.first[0])}. ${esc(p.name)} · ${p.np} · age ${p.age}</option>`
        )
        .join('')}</select>`;
      const st = `<select data-pfk="${i}" aria-label="Personal focus stat ${i + 1}">${(gk
        ? ['gk', ...PF_STATS]
        : PF_STATS
      )
        .map(k => `<option value="${k}"${x && x.k === k ? ' selected' : ''}>${SN[k]}</option>`)
        .join('')}</select>`;
      return `<div class="pfrow">${pl}${st}</div>`;
    };
  return `<p class="note">Monday and Wednesday are training days: set the plan here, then train or rest from the week panel. How fast a player grows depends on his age, his professionalism and a hidden potential per stat, which shows itself the more he trains it.</p>
 <h3 style="margin-top:0">Squad focus</h3><div class="grid">${FOCI.map(
   f =>
     `<button class="opt" data-fo="${f.id}" aria-pressed="${plan.focus === f.id}"><b>${f.n}</b><span>${f.txt}</span><span>${
       Object.keys(f.st)
         .map(k => SN[k])
         .join(' · ') || 'Familiarity'
     }</span></button>`
 ).join('')}</div>
 ${
   plan.focus === 'tac'
     ? `<h3>Which style</h3><div class="seg">${Object.entries(STYLES)
         .map(
           ([k, st]) =>
             `<button class="opt" style="flex:1;min-width:110px" data-sty="${k}" aria-pressed="${plan.style === k}"><b>${st.name}</b><span>Familiarity ${Math.round(T.fam[k])}</span></button>`
         )
         .join('')}</div>`
     : ''
 }
 <h3>Intensity</h3><div class="seg">${INTENS.map(
   ([k, n, mul, cost]) =>
     `<button class="opt" style="flex:1;min-width:110px" data-int="${k}" aria-pressed="${plan.int === k}"><b>${n}</b><span>${mul}× growth · −${cost} fitness${k === 'hard' ? ' · injury risk' : ''}</span></button>`
 ).join('')}</div>
 <h3>Personal focus</h3><p class="note" style="margin-top:0">Up to three players get extra work on one stat, on top of the squad session. A little more tiring for them.</p>
 ${[0, 1, 2].map(i => pfSel(plan.pf[i], i)).join('')}
 <h3>Style familiarity</h3>${Object.entries(STYLES)
   .map(
     ([k, st]) =>
       `<div class="rowl" style="margin-top:8px"><span>${st.name}</span><span>${Math.round(T.fam[k])}</span></div><div class="bar"><i style="width:${T.fam[k]}%"></i></div>`
   )
   .join('')}`;
}
function miniForm(f, on) {
  return `<svg class="mini" viewBox="0 0 105 50" preserveAspectRatio="none"><rect x="1" y="1" width="103" height="48" fill="none" stroke="rgba(255,255,255,.6)"/><line x1="52.5" y1="1" x2="52.5" y2="49" stroke="rgba(255,255,255,.6)"/>${FORM[f].map(([x, y]) => `<circle cx="${x * 1.3 * 105}" cy="${y * 44 + 3}" r="3.2" fill="${on ? '#f2a93b' : '#fff'}" stroke="#1d2a44"/>`).join('')}</svg>`;
}
function tacticsHTML(lockForm) {
  const T = US();
  return `${
    lockForm
      ? ''
      : `<h3 style="margin-top:0">Formation</h3><div class="grid">${Object.keys(FORM)
          .map(
            f =>
              `<button class="opt" data-f="${f}" aria-pressed="${T.tactic.form === f}"><b>${f}</b>${miniForm(f, T.tactic.form === f)}</button>`
          )
          .join('')}</div>`
  }
 <h3>Playing style</h3><div class="grid">${Object.entries(STYLES)
   .map(
     ([k, s]) =>
       `<button class="opt" data-s="${k}" aria-pressed="${T.tactic.style === k}"><b>${s.name}</b><span>${s.desc}</span><span>Familiarity ${Math.round(T.fam[k])}</span><div class="bar"><i style="width:${T.fam[k]}%"></i></div></button>`
   )
   .join('')}</div>
 <h3>Mentality</h3><div class="seg">${MENT.map((m, i) => `<button class="opt" style="flex:1;min-width:110px" data-m="${i}" aria-pressed="${T.tactic.ment === i}"><b>${m}</b></button>`).join('')}</div>
 ${setPiecesHTML()}`;
}
/* who takes the dead balls. Unset, or not on the pitch: the best man available picks it up */
const SP_ROLES = [
  ['pen', 'Penalties'],
  ['fk', 'Free kicks in shooting range'],
  ['cross', 'Free kicks out wide'],
  ['corner', 'Corners']
];
const CRN_MODES = [
  ['auto', 'Taker decides'],
  ['near', 'Near post'],
  ['far', 'Far post'],
  ['short', 'Short corner']
];
const FK_MODES = [
  ['auto', 'Taker decides'],
  ['shoot', 'Shoot'],
  ['cross', 'Cross it in']
];
function setPiecesHTML() {
  const T = US(),
    sp = (T.sp = T.sp || {}),
    sel = k =>
      `<select data-sp="${k}" aria-label="${SP_ROLES.find(r => r[0] === k)[1]} taker"><option value="">Auto (best on the pitch)</option>${T.squad
        .filter(p => p.pos !== 'GK')
        .map(
          (p, i) =>
            `<option value="${p.id}"${sp[k] === p.id ? ' selected' : ''}>${esc(p.first[0])}. ${esc(p.name)} · ${p.np} · SHO ${p.sho} PAS ${p.pas}${T.squad.indexOf(p) > 10 ? ' (bench)' : ''}</option>`
        )
        .join('')}</select>`;
  return `<h3>Set pieces</h3><div class="spk">${SP_ROLES.map(([k, n]) => `<label><span>${n}</span>${sel(k)}</label>`).join('')}</div>
 <div class="rowl" style="margin-top:10px"><span>Free kick in shooting range</span></div><div class="seg">${FK_MODES.map(([k, n]) => `<button class="opt" style="flex:1;min-width:110px" data-fkm="${k}" aria-pressed="${(sp.fkMode || 'auto') === k}"><b>${n}</b></button>`).join('')}</div>
 <div class="rowl" style="margin-top:10px"><span>Corner routine</span></div><div class="seg">${CRN_MODES.map(([k, n]) => `<button class="opt" style="flex:1;min-width:100px" data-crn="${k}" aria-pressed="${(sp.crn || 'auto') === k}"><b>${n}</b></button>`).join('')}</div>`;
}
function renderLeague() {
  const rows = table();
  return `<div class="scroll"><table><thead><tr><th>#</th><th>Club</th><th></th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th></tr></thead><tbody>
 ${rows
   .map((x, k) => {
     const r = x.t.row;
     return `<tr class="${x.i === 0 ? 'me' : ''}"><td>${k + 1}</td><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${x.t.col};border:2px solid ${x.t.col2};vertical-align:-1px;margin-right:6px"></span>${esc(x.t.name)}</td><td></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`;
   })
   .join('')}</tbody></table></div>
 ${G.last ? `<h3>Week ${G.last.week} results</h3>${resultsList(G.last.res)}` : '<p class="note" style="margin-top:12px">No matches played yet this season.</p>'}
 ${G.history.length ? `<h3>Past seasons</h3>${G.history.map(h => `<div class="rowl"><span>Season ${h.s}</span><span>${h.pos}${['th', 'st', 'nd', 'rd'][h.pos] || 'th'} · ${h.pts} pts</span></div>`).join('')}` : ''}`;
}
const resultsList = res =>
  res
    .map(
      ([h, a, gh, ga]) =>
        `<div class="rowl" style="color:var(--ink);${h === 0 || a === 0 ? 'font-weight:800' : ''}"><span style="flex:1">${esc(G.teams[h].name)}</span><span>${gh} – ${ga}</span><span style="flex:1;text-align:right">${esc(G.teams[a].name)}</span></div>`
    )
    .join('');
function renderPanel() {
  document
    .querySelectorAll('#tabs button')
    .forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  $('#panel').innerHTML =
    tab === 'squad'
      ? renderSquad()
      : tab === 'train'
        ? renderTrain()
        : tab === 'tactics'
          ? tacticsHTML(false)
          : tab === 'club'
            ? renderClub()
            : tab === 'mkt'
              ? renderTransfers()
              : renderLeague();
}
function renderHub() {
  clubInit();
  renderTop();
  renderNext();
  renderPanel();
  drawPrev();
}
function tacticClick(e) {
  const b = e.target.closest('button');
  if (!b) return false;
  const T = US();
  if (b.dataset.f) {
    T.tactic.form = b.dataset.f;
    return true;
  }
  if (b.dataset.s) {
    T.tactic.style = b.dataset.s;
    return true;
  }
  if (b.dataset.m) {
    T.tactic.ment = +b.dataset.m;
    return true;
  }
  if (b.dataset.crn) {
    (T.sp = T.sp || {}).crn = b.dataset.crn;
    return true;
  }
  if (b.dataset.fkm) {
    (T.sp = T.sp || {}).fkMode = b.dataset.fkm;
    return true;
  }
  return false;
}
/* set-piece taker dropdowns */
document.addEventListener('change', e => {
  /* personal focus: player and stat per row */
  const pf = e.target.closest && e.target.closest('select[data-pfp],select[data-pfk]');
  if (pf) {
    const plan = trainPlan(US()),
      rows = [0, 1, 2].map(i => plan.pf[i] || null),
      i = +(pf.dataset.pfp ?? pf.dataset.pfk);
    if (pf.dataset.pfp != null)
      rows[i] = pf.value ? { id: pf.value, k: (rows[i] && rows[i].k) || 'sho' } : null;
    else if (rows[i]) rows[i].k = pf.value;
    plan.pf = rows.filter(Boolean);
    save();
    renderHub();
    return;
  }
  const s = e.target.closest && e.target.closest('select[data-sp]');
  if (!s) return;
  const T = US();
  (T.sp = T.sp || {})[s.dataset.sp] = s.value || null;
  save();
});
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  tab = b.dataset.t;
  sel = null;
  renderPanel();
});
$('#panel').addEventListener('click', e => {
  const T = US();
  if (tab === 'club' && clubClick(e)) return;
  if (tab === 'mkt' && transfersClick(e)) return;
  if (tab === 'squad') {
    const ib = e.target.closest('[data-card]');
    if (ib) {
      openCard(T.squad[+ib.dataset.card]);
      return;
    }
    const tr = e.target.closest('tr.pick');
    if (e.target.closest('#auto')) {
      autoPick(T);
      sel = null;
      save();
      renderHub();
      return;
    }
    if (tr) {
      const i = +tr.dataset.i;
      if (sel === null) sel = i;
      else {
        if (sel !== i) {
          [T.squad[sel], T.squad[i]] = [T.squad[i], T.squad[sel]];
          save();
        }
        sel = null;
      }
      renderHub();
    }
    return;
  }
  if (tab === 'train') {
    const b = e.target.closest('button'),
      plan = trainPlan(US());
    if (!b) return;
    if (b.dataset.fo) plan.focus = b.dataset.fo;
    else if (b.dataset.int) plan.int = b.dataset.int;
    else if (b.dataset.sty) plan.style = b.dataset.sty;
    else return;
    save();
    renderHub();
    return;
  }
  if (tab === 'tactics' && tacticClick(e)) {
    save();
    renderHub();
  }
});
$('#panel').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('tr.pick')) e.target.click();
});
$('#next').addEventListener('click', e => {
  if (G.youth && !G.youth.done && youthClick(e)) return;
  if (e.target.closest('#kick')) startMatch();
  if (e.target.closest('#kickF')) startMatch(G.fr.team);
  if (e.target.closest('#kickP')) startMatch(preOpp());
  if (e.target.closest('#preSkip')) {
    preOver(false);
    renderHub();
  }
  if (e.target.closest('#frYes') || e.target.closest('#frNo')) {
    G.fr.state = e.target.closest('#frYes') ? 'yes' : 'no';
    save();
    renderHub();
  }
  if (e.target.closest('#frSkip')) {
    G.fr.state = 'no';
    dayAction('rest');
  }
  if (e.target.closest('#dTrain')) dayAction('train');
  if (e.target.closest('#dRest')) dayAction('rest');
  if (e.target.closest('#newSeason')) newSeason();
});
