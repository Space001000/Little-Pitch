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
  sel = null,
  trainMsg = '';
function renderTop() {
  const r = US().row;
  $('#chipSeason').textContent = `Season ${G.season}`;
  $('#chipWeek').textContent = G.week < WEEKS ? `Week ${G.week + 1} of ${WEEKS}` : 'Season over';
  $('#chipRec').textContent = `${r.w}W ${r.d}D ${r.l}L`;
}
function renderNext() {
  const el = $('#next');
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
  el.innerHTML = `<div class="rowl"><span>Next match · ${h === 0 ? 'Home' : 'Away'}</span><span>${G.trained ? 'Trained ✓' : 'Not trained yet'}</span></div>
 <div class="vs"><svg class="badge" viewBox="0 0 30 34"><path d="M15 1 28 5v11c0 9-6 14-13 17C8 30 2 25 2 16V5z" fill="${opp.col2}"/><path d="M15 4 25 7v9c0 7-4.5 11-10 13.6C9.5 27 5 23 5 16V7z" fill="${opp.col}"/></svg><h2>${esc(opp.name)}</h2></div>
 <div class="rowl"><span>${pos}${['th', 'st', 'nd', 'rd'][pos] || 'th'} in the table · ${opp.tactic.form}, ${STYLES[opp.tactic.style].name}</span></div>
 <div class="rowl"><span>Your XI</span><span>${ru.toFixed(0)}</span></div><div class="bar"><i style="width:${ru}%"></i></div>
 <div class="rowl"><span>Their XI</span><span>${ro.toFixed(0)}</span></div><div class="bar"><i style="width:${ro}%;background:${opp.col === '#eef3f7' ? '#9fb3c8' : opp.col}"></i></div>
 <div class="rowl"><span>Plan: ${US().tactic.form}, ${STYLES[US().tactic.style].name}</span><span>Familiarity ${Math.round(US().fam[US().tactic.style])}</span></div>
 <button class="go" id="kick">Kick off ▶</button>`;
}
const fitCol = f => (f > 75 ? '#2fb35a' : f > 50 ? '#e9b42d' : '#e2574c');
function renderSquad() {
  const T = US(),
    sl = FORM[T.tactic.form];
  return `<p class="note">Your first eleven line up in the slots below. Tap one player, then another, to swap them. Next to each name is his natural position: grey when he plays it, amber when he is near it, red when he is out of position (he plays a bit worse there).</p>
 <div class="seg" style="margin-bottom:10px"><button id="auto">Auto-pick best XI</button></div>
 <div class="scroll"><table><thead><tr><th>Slot</th><th>#</th><th>Player</th><th>Ovr</th><th>PAC</th><th>SHO</th><th>PAS</th><th>TAC</th><th>DRB</th><th>STR</th><th>STA</th><th>GK</th><th>Fitness</th><th>Goals</th></tr></thead><tbody>
 ${T.squad
   .map((p, i) => {
     const r = i < 11 ? sl[i][2] : null,
       nf = i < 11 ? npFit(p.np, sl[i]) : 1;
     return `<tr class="pick${sel === i ? ' sel' : ''}${i === 11 ? ' benchgap' : ''}" data-i="${i}" tabindex="0"><td><span class="role ${r || 'BN'}">${r || 'SUB'}</span></td><td>${p.num}</td><td><button class="info" data-card="${i}" aria-label="Player card for ${esc(p.name)}">i</button> ${esc(p.first[0])}. ${esc(p.name)} <span class="${nf === 0 ? 'oop' : ''}" title="${NP_NAME[p.np]}${nf === 0 ? ', out of position' : nf === 0.5 ? ', near his position' : ''}" style="font-size:12px;color:${nf === 0 ? '' : nf === 0.5 ? '#e9b42d' : 'var(--mute)'}">${p.np}</span>${(
       p.tr || []
     )
       .filter(t => t.found)
       .map(
         t =>
           `<span class="tb${TRAITS[t.id].flaw ? ' fl' : ''}" title="${TRAITS[t.id].n}">${TRAITS[t.id].flaw ? '⚠' : '★'}</span>`
       )
       .join(
         ''
       )}</td><td><b>${ovr(p, r || p.pos)}</b></td><td>${p.pac}</td><td>${p.sho}</td><td>${p.pas}</td><td>${p.tac}</td><td>${p.drb}</td><td>${p.str}</td><td>${p.sta}</td><td>${p.gk}</td><td><span class="fit"><i style="width:${p.fit}%;background:${fitCol(p.fit)}"></i></span> ${Math.round(p.fit)}</td><td>${p.goals}</td></tr>`;
   })
   .join('')}
 </tbody></table></div>`;
}
function renderTrain() {
  const T = US();
  return `<p class="note">One session a week. Style drills raise how well the squad understands that way of playing: with low familiarity they forget the plan and improvise.</p>
 <div class="grid">${DRILLS.map(
   d =>
     `<button class="opt" data-d="${d.id}" ${G.trained ? 'disabled' : ''} aria-pressed="${G.trained === d.id}"><b>${d.name}</b><span>${d.txt}</span><span>${d.style ? `Teaches ${STYLES[d.style].name} · ` : ''}${
       Object.keys(d.st)
         .map(k => '+' + SN[k])
         .join(', ') || '+fitness'
     }</span></button>`
 ).join('')}</div>
 ${trainMsg ? `<div class="res">${trainMsg}</div>` : G.trained ? `<div class="res">Training's done for this week. Time for the match.</div>` : ''}
 <h3>Style familiarity</h3>${Object.entries(STYLES)
   .map(
     ([k, s]) =>
       `<div class="rowl" style="margin-top:8px"><span>${s.name}</span><span>${Math.round(T.fam[k])}</span></div><div class="bar"><i style="width:${T.fam[k]}%"></i></div>`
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
 <div class="rowl" style="margin-top:10px"><span>Free kick in shooting range</span></div><div class="seg">${FK_MODES.map(([k, n]) => `<button class="opt" style="flex:1;min-width:110px" data-fkm="${k}" aria-pressed="${(sp.fkMode || 'auto') === k}"><b>${n}</b></button>`).join('')}</div>`;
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
          : renderLeague();
}
function renderHub() {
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
  if (b.dataset.fkm) {
    (T.sp = T.sp || {}).fkMode = b.dataset.fkm;
    return true;
  }
  return false;
}
/* set-piece taker dropdowns */
document.addEventListener('change', e => {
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
    const b = e.target.closest('[data-d]');
    if (b && !G.trained) train(b.dataset.d);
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
  if (e.target.closest('#kick')) startMatch();
  if (e.target.closest('#newSeason')) newSeason();
});
function train(id) {
  const d = DRILLS.find(x => x.id === id),
    T = US();
  const gains = {};
  for (const p of T.squad) {
    if (id === 'rest') {
      p.fit = Math.min(100, p.fit + 25);
      continue;
    }
    p.fit = Math.max(30, p.fit - 6);
    for (const [k, w] of Object.entries(d.st)) {
      const roll = R() * w * (p[k] > 75 ? 0.5 : 1) * (0.7 + 0.6 * (p.ps ? p.ps.pro : 0.5));
      const g = roll > 0.8 ? 2 : roll > 0.35 ? 1 : 0;
      if (g) {
        p[k] = Math.min(95, p[k] + g);
        gains[k] = (gains[k] || 0) + g;
      }
    }
    if (p.pos === 'GK' && R() < 0.45) {
      p.gk = Math.min(95, p.gk + 1);
      gains.gk = (gains.gk || 0) + 1;
    }
  }
  let fm = '';
  if (d.style) {
    const b = T.fam[d.style];
    for (const k in T.fam) if (k !== d.style) T.fam[k] = Math.max(10, T.fam[k] - 2);
    T.fam[d.style] = Math.min(100, b + ri(10, 14));
    fm = ` ${STYLES[d.style].name} familiarity ${Math.round(b)} → ${Math.round(T.fam[d.style])}.`;
  }
  trainMsg =
    id === 'rest'
      ? 'The squad put their feet up. Fitness +25 across the board.'
      : `${d.name} done. Squad gained ${
          Object.entries(gains)
            .map(([k, v]) => `+${v} ${SN[k]}`)
            .join(', ') || 'a little confidence'
        }.${fm}`;
  G.trained = id;
  save();
  renderHub();
}
