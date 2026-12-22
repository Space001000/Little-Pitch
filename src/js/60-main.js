document.querySelectorAll('[data-sp]').forEach(b =>
  b.addEventListener('click', () => {
    speed = +b.dataset.sp;
    document.querySelectorAll('[data-sp]').forEach(x => x.setAttribute('aria-pressed', x === b));
  })
);
const nb = $('#names'),
  nl = () => nb.setAttribute('aria-pressed', NAMES);
nl();
nb.onclick = () => {
  NAMES = !NAMES;
  try {
    localStorage.setItem('littlepitch.names', NAMES ? 'on' : 'off');
  } catch (e) {}
  nl();
  if (M) draw();
};
const zb = $('#zoom'),
  zl = () => (zb.textContent = ZOOM === 'close' ? 'Zoom: close' : 'Zoom: wide');
zl();
zb.addEventListener('click', () => {
  ZOOM = ZOOM === 'close' ? 'wide' : 'close';
  try {
    localStorage.setItem('littlepitch.zoom', ZOOM);
  } catch (e) {}
  zl();
  draw();
});
$('#skip').addEventListener('click', () => {
  if (!M || M.state !== 'play') return;
  if (M.replay) endReplay();
  $('#skip').disabled = true;
  M.skip = true;
  let n = 0;
  while (M.state === 'play' && n++ < 60000) step();
  if (M.state === 'ft') hud(true);
});
$('#reset').addEventListener('click', () =>
  openModal(
    `<h2>Start a new club?</h2><p>This wipes your current squad, training and league progress.</p><div class="seg"><button class="go" id="rsYes" style="flex:1">Yes, fresh start</button><button id="rsNo" style="flex:1">Keep my club</button></div>`
  )
);
let idle = 0;
const loop = () => {
  if (!M && $('#hub').style.display !== 'none' && ++idle % 3 === 0) drawPrev();
  requestAnimationFrame(loop);
};
if (G.week >= WEEKS && !G.history.find(h => h.s === G.season)) seasonEnd();
renderHub();
if (FRESH) openOnb();
loop();
document.fonts &&
  document.fonts.ready.then(() => {
    drawPrev();
  });
/* test handle: lets tools/sim play seeded matches in the real page */
window.__lp = {
  get G() {
    return G;
  },
  setFormation(f) {
    US().tactic.form = f;
  },
  on(f) {
    listeners.push(f);
  },
  seedRng,
  endReplay,
  newSeason,
  ensureMarket,
  renderHub,
  freshGame() {
    G = newGame();
    for (const T of G.teams) for (const p of T.squad) persona(p);
  },
  startMatch,
  step,
  refPose,
  kickoff,
  closeModal,
  get M() {
    return M;
  },
  get R() {
    return R;
  },
  set nextSeed(v) {
    nextSeed = v;
  },
  stopLoop() {
    cancelAnimationFrame(raf);
  }
};

/* match day: subs and touchline shouts */
$('#shouts').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !M) return;
  if (b.id === 'subBtn') openSubs();
  else if (b.dataset.sh) shout(b.dataset.sh);
});
