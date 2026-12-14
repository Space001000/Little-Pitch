/* seeded randomness: the match engine draws from R, which startMatch seeds, so a seed replays a match exactly.
   RV is for looks and other things that must never change the course of a match. */
const mulberry = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let R = Math.random;
const RV = Math.random,
  seedRng = s => {
    R = mulberry(s >>> 0);
  },
  newSeed = () => Math.floor(Math.random() * 4294967296);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  rnd = (a, b) => a + R() * (b - a),
  ri = (a, b) => Math.floor(a + R() * (b - a + 1)),
  pick = a => a[Math.floor(R() * a.length)],
  hyp = Math.hypot;
/* engine events: the game itself ignores them; tools such as the match lab listen in.
   Listening must never draw from R, or the match would change. */
const listeners = [];
const emit = (type, data) => {
  for (const f of listeners) f(type, data);
};
/* Fisher-Yates: sorting with a random comparator gives different orders in different browsers */
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
/* a player's short name, "J. Smith": nm() for plain text, pName() for HTML */
const nm = p => `${p.first[0]}. ${p.name}`;
const pName = p => esc(nm(p));
const $ = s => document.querySelector(s);
const KEY = 'littlepitch.v1',
  WEEKS = 14;
