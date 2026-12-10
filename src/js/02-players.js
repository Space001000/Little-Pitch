let uidN = Date.now() % 100000;
const uid = () => 'p' + uidN++;
const ovr = (p, r) =>
  Math.round(
    r === 'GK'
      ? p.gk
      : r === 'DF'
        ? 0.45 * p.tac + 0.2 * p.pac + 0.2 * p.pas + 0.15 * p.sta
        : r === 'MF'
          ? 0.4 * p.pas + 0.15 * p.tac + 0.2 * p.sho + 0.15 * p.sta + 0.1 * p.pac
          : 0.5 * p.sho + 0.3 * p.pac + 0.2 * p.pas
  );

function mkPlayer(pos, lvl, used) {
  let name,
    n = 0;
  do {
    name = pick(LAST);
  } while (used.has(name) && n++ < 60);
  used.add(name);
  const v = () => clamp(Math.round(lvl + rnd(-8, 8)), 12, 92);
  const p = {
    id: uid(),
    first: pick(FIRST),
    name,
    pos,
    pac: v(),
    sho: v(),
    pas: v(),
    tac: v(),
    sta: v(),
    gk: ri(5, 18),
    fit: 100,
    goals: 0,
    apps: 0,
    skin: pick(SKIN),
    hair: pick(HAIR)
  };
  const b = (k, d) => (p[k] = clamp(p[k] + d, 8, 95));
  if (pos === 'GK') {
    p.gk = clamp(v() + 5, 10, 95);
    b('sho', -22);
    b('pac', -8);
  }
  if (pos === 'DF') {
    b('tac', 10);
    b('sho', -12);
  }
  if (pos === 'MF') {
    b('pas', 9);
    b('sta', 5);
  }
  if (pos === 'FW') {
    b('sho', 11);
    b('pac', 5);
    b('tac', -14);
  }
  return persona(p);
}
