/* ---------- club badges: a shape, a pattern and an emblem in the club's two colours ----------
   Clubs without one (AI clubs, old saves) get a fixed badge worked out from their name, so it never changes.
   Drawing only: nothing here touches a match. */
const BADGE_SHAPES = {
  shield: 'M15 1 28 5v11c0 9-6 14-13 17C8 30 2 25 2 16V5z',
  round: 'M15 2a15 15 0 1 0 .01 0z',
  crest: 'M3 3h24v14c0 8-6 13-12 16C9 30 3 25 3 17z',
  diamond: 'M15 1 29 17 15 33 1 17z',
  square: 'M3 3h24v28H3z'
};
const BADGE_PATTERNS = ['plain', 'halves', 'stripes', 'hoops', 'sash', 'chevron', 'quarters'];
const BADGE_EMBLEMS = {
  ball: ['..####..', '.##..##.', '#..##..#', '#.####.#', '#.####.#', '#..##..#', '.##..##.', '..####..'],
  star: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '........'],
  oak: ['.######.', '########', '########', '.######.', '...##...', '...##...', '..####..', '........'],
  anchor: ['...##...', '..#..#..', '...##...', '########', '...##...', '#..##..#', '.#.##.#.', '..####..'],
  crown: ['#..##..#', '##.##.##', '########', '########', '.######.', '.######.', '........', '........'],
  bird: ['........', '##....##', '.##..##.', '..####..', '...##...', '........', '........', '........'],
  fish: ['........', '...###..', '#.#####.', '########', '#.#####.', '...###..', '........', '........'],
  castle: ['#.#..#.#', '########', '########', '.######.', '.##..##.', '.##..##.', '.######.', '........']
};
/* the three letters on the scoreboard */
const shortOf = T =>
  T.short ||
  T.name
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')[0]
    .slice(0, 3)
    .toUpperCase();
/* his badge, or one worked out from the club name */
function badgeOf(T) {
  if (T.badge) return T.badge;
  const h = k => hashN(T.name + k),
    pk = (a, k) => a[Math.floor(h(k) * a.length)];
  return {
    shape: pk(Object.keys(BADGE_SHAPES), 's'),
    pattern: pk(BADGE_PATTERNS, 'p'),
    emblem: pk(Object.keys(BADGE_EMBLEMS), 'e')
  };
}
let badgeN = 0;
/* the badge as inline SVG; c1/c2 default to the club's colours */
function badgeSVG(b, c1, c2, cls = 'badge') {
  const p = BADGE_SHAPES[b.shape] || BADGE_SHAPES.shield,
    id = 'bc' + ++badgeN;
  let pat = '';
  if (b.pattern === 'halves') pat = `<rect x="15" y="0" width="15" height="34" fill="${c2}"/>`;
  if (b.pattern === 'stripes')
    pat = [3, 11, 19, 27].map(x => `<rect x="${x - 2}" y="0" width="4" height="34" fill="${c2}"/>`).join('');
  if (b.pattern === 'hoops')
    pat = [5, 15, 25].map(y => `<rect x="0" y="${y - 2.5}" width="30" height="5" fill="${c2}"/>`).join('');
  if (b.pattern === 'sash') pat = `<path d="M-2 6 6 -2 32 28 24 36z" fill="${c2}"/>`;
  if (b.pattern === 'chevron') pat = `<path d="M0 10 15 22 30 10v7L15 29 0 17z" fill="${c2}"/>`;
  if (b.pattern === 'quarters')
    pat = `<rect x="15" y="0" width="15" height="17" fill="${c2}"/><rect x="0" y="17" width="15" height="17" fill="${c2}"/>`;
  const busy = b.pattern && b.pattern !== 'plain';
  let em = '';
  const g = b.emblem && BADGE_EMBLEMS[b.emblem];
  if (g || b.initials) {
    if (busy) em += `<circle cx="15" cy="16.5" r="7.6" fill="${c1}" stroke="${c2}" stroke-width="1"/>`;
    if (g) {
      const s = 1.4,
        ox = 15 - 4 * s,
        oy = 16.5 - 4 * s;
      g.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '#')
            em += `<rect x="${(ox + x * s).toFixed(2)}" y="${(oy + y * s).toFixed(2)}" width="${s}" height="${s}" fill="${c2}"/>`;
        })
      );
    } else
      em += `<text x="15" y="19.5" text-anchor="middle" font-family="monospace" font-weight="700" font-size="7.5" fill="${c2}">${esc(String(b.initials).slice(0, 3))}</text>`;
  }
  return `<svg class="${cls}" viewBox="-1 -1 32 36" shape-rendering="crispEdges" aria-hidden="true"><defs><clipPath id="${id}"><path d="${p}"/></clipPath></defs><path d="${p}" fill="${c1}"/><g clip-path="url(#${id})">${pat}${em}</g><path d="${p}" fill="none" stroke="#13261a" stroke-width="1.2"/></svg>`;
}
const badgeH = (T, cls) => badgeSVG(badgeOf(T), T.col, T.col2, cls);
