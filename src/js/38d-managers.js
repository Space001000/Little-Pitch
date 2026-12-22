/* ---------- the other manager during a match ----------
   He has the same orders we have: a man on our danger man, the line, the mentality. How soon he uses them
   depends on the man: a sharp manager sees it early, a steady one takes his time or waits for half-time,
   a stubborn one never changes a thing. It follows from his name and how well his plan suits his squad,
   so it is the same every match and in saves from before this existed. */
const MGR_KIND = {
  sharp: 'He is quick to change things when a match goes against him.',
  steady: 'He gives his plan time, but he does change it.',
  stubborn: 'He never changes his plan, whatever happens.'
};
function mgrKind(T) {
  const g = T.mgr;
  if (g && g.prev) return g.fit === 'bad' ? 'stubborn' : 'steady';
  const x = hashN((g ? g.n : T.name) + 'flex') + (g ? { good: 0.12, half: 0, bad: -0.3 }[g.fit] || 0 : 0);
  return x > 0.62 ? 'sharp' : x > 0.25 ? 'steady' : 'stubborn';
}
/* what he has seen of our man today: goals weigh double, good chances single */
const mgrSeen = p => 2 * M.scorers.filter(s => s.ti === 0 && s.pid === p.id).length + (M.threat[p.id] || 0);
listeners.push((type, d) => {
  if (type === 'shot' && M && M.threat && d.m.ti === 0 && !d.m.pen && d.D < 20)
    M.threat[d.m.p.id] = (M.threat[d.m.p.id] || 0) + 1;
});
function mgrMark(q, early) {
  const X = PREF.mgr,
    m = markersFor(
      M.ms.filter(o => o.ti === 1 && !o.gk && !o.inj && !o.man && !waiting(1).some(w => w.m === o)),
      q
    )[0];
  if (!m) return false;
  giveOrder(m, q, 'mark');
  say(
    early
      ? `${m.p.name} has one job today: ${q.p.name}.`
      : `${M.teams[1].name} change it: ${m.p.name} is marking ${q.p.name} now.`,
    false,
    true
  );
  M.mgr.next = M.t * MPS + X.gap;
  return true;
}
function mgrStart() {
  const kind = mgrKind(M.oppT);
  M.threat = {};
  M.mgr = { kind, due: {}, next: 0, t: 0, was: { ...M.teams[1].tactic } };
}
/* a man who has been scoring all season gets a marker from kick-off, if their manager does his homework */
function mgrPlan() {
  const G0 = PREF.mgr.known[M.mgr.kind];
  if (!G0) return;
  const q = M.ms
    .filter(
      m => m.ti === 0 && !m.gk && (m.p.goals || 0) >= G0 && m.p.goals >= PREF.mgr.rate * (m.p.apps || 1)
    )
    .sort((a, c) => c.p.goals - a.p.goals)[0];
  if (q) mgrMark(q, true);
}
function mgrTick() {
  const S = M.mgr,
    X = PREF.mgr;
  if (!S || S.kind === 'stubborn' || M.so || M.t < S.t) return;
  S.t = M.t + 1;
  const mn = M.t * MPS,
    sharp = S.kind === 'sharp',
    T = M.teams[1].tactic,
    diff = M.score[1] - M.score[0];
  if (!S.pre) {
    S.pre = true;
    mgrPlan();
  }
  /* one of ours is hurting them: it takes him a while to act on it, half-time is always a good moment */
  for (const q of mn < 84 ? M.ms : []) {
    if (q.ti || q.gk || M.ms.some(o => o.man === q)) continue;
    const seen = mgrSeen(q.p);
    if (seen < X.seen[S.kind]) continue;
    if (S.due[q.p.id] == null) S.due[q.p.id] = mn + X.wait[S.kind];
    if (mn < S.next || (mn < S.due[q.p.id] && !(M.half === 2 && mn < 48))) continue;
    if (M.ms.filter(o => o.ti === 1 && o.man).length < 2 && mgrMark(q)) return;
  }
  if (mn < S.next) return;
  /* the marker isn't enough: everybody drops off */
  if (!S.deep && M.ms.some(o => o.ti === 1 && o.man && mgrSeen(o.man.p) >= X.deep[S.kind])) {
    S.deep = true;
    T.line = -1;
    S.next = mn + X.gap;
    say(`${M.teams[1].name} drop their back line.`, false, true);
    return;
  }
  /* late on, the score decides */
  if (mn > X.late[S.kind]) {
    const want = diff < 0 && diff > -3 ? 2 : diff === 1 ? 0 : S.was.ment;
    if (want !== T.ment) {
      T.ment = want;
      if (!S.deep) T.line = want === 0 ? -1 : 0;
      S.next = mn + X.gap;
      if (want === 2) say(`${M.teams[1].name} send more men forward.`, false, true);
      else if (want === 0) say(`${M.teams[1].name} pull everyone back.`, false, true);
    }
  }
}
