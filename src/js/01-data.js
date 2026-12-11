const FIRST = [
  'Alf',
  'Bram',
  'Cas',
  'Dex',
  'Eli',
  'Finn',
  'Gus',
  'Hal',
  'Ivo',
  'Jem',
  'Kit',
  'Lou',
  'Mo',
  'Ned',
  'Oz',
  'Pip',
  'Rex',
  'Sol',
  'Tam',
  'Wes',
  'Yan',
  'Zed',
  'Bo',
  'Cy',
  'Dan',
  'Teo',
  'Rui',
  'Lev',
  'Ari',
  'Nico'
];
const LAST = [
  'Pebble',
  'Hollis',
  'Marsh',
  'Crane',
  'Dunlop',
  'Fairley',
  'Gage',
  'Quill',
  'Rook',
  'Sutter',
  'Vale',
  'Wren',
  'Yarrow',
  'Bly',
  'Corr',
  'Ashby',
  'Penn',
  'Lowe',
  'Mott',
  'Tully',
  'Birch',
  'Kemp',
  'Frith',
  'Oakes',
  'Pike',
  'Shaw',
  'Thorne',
  'Huxley',
  'Moss',
  'Ferris',
  'Lark',
  'Dyer',
  'Nash',
  'Sallow',
  'Brook',
  'Cobb',
  'Haze',
  'Ives',
  'Jory',
  'Keel'
];
const SKIN = ['#f1c7a3', '#e0ac85', '#c68863', '#a1663f', '#7a4a2b', '#f6d5b8'];
const HAIR = ['#2b1d14', '#5a3a22', '#c58b3c', '#e8d27a', '#1a1a1a', '#8a3b1f', '#d9d9d9'];
const CLUBS = [
  { name: 'Mossbank Rovers', col: '#f2a93b', col2: '#1d2a44' },
  { name: 'Harbour Gulls', col: '#eef3f7', col2: '#2b6cb0' },
  { name: 'Kiln Street', col: '#c0392b', col2: '#f4f4f4' },
  { name: 'Dunmore Athletic', col: '#2c3e50', col2: '#f1c40f' },
  { name: 'Bramble United', col: '#7d3c98', col2: '#f5f5f5' },
  { name: 'Copperfield', col: '#8b1e3f', col2: '#f0d9a8' },
  { name: 'Northpoint', col: '#1f6fd1', col2: '#ffffff' },
  { name: 'Saltmarsh Town', col: '#f06292', col2: '#2e4053' }
];
const FORM = {
  '4-4-2': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.45, 0.15, 'MF'],
    [0.42, 0.38, 'MF'],
    [0.42, 0.62, 'MF'],
    [0.45, 0.85, 'MF'],
    [0.68, 0.38, 'FW'],
    [0.68, 0.62, 'FW']
  ],
  '4-3-3': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.42, 0.3, 'MF'],
    [0.38, 0.5, 'MF'],
    [0.42, 0.7, 'MF'],
    [0.7, 0.16, 'FW'],
    [0.74, 0.5, 'FW'],
    [0.7, 0.84, 'FW']
  ],
  '3-5-2': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.28, 'DF'],
    [0.18, 0.5, 'DF'],
    [0.2, 0.72, 'DF'],
    [0.45, 0.1, 'MF'],
    [0.4, 0.32, 'MF'],
    [0.37, 0.5, 'MF'],
    [0.4, 0.68, 'MF'],
    [0.45, 0.9, 'MF'],
    [0.68, 0.4, 'FW'],
    [0.68, 0.6, 'FW']
  ],
  '5-3-2': [
    [0.04, 0.5, 'GK'],
    [0.24, 0.08, 'DF'],
    [0.18, 0.3, 'DF'],
    [0.17, 0.5, 'DF'],
    [0.18, 0.7, 'DF'],
    [0.24, 0.92, 'DF'],
    [0.42, 0.3, 'MF'],
    [0.42, 0.5, 'MF'],
    [0.42, 0.7, 'MF'],
    [0.68, 0.4, 'FW'],
    [0.68, 0.6, 'FW']
  ]
};
const STYLES = {
  short: { name: 'Tiki-taka', desc: 'Short, patient passing triangles.' },
  direct: { name: 'Direct', desc: 'Balls over the top for runners.' },
  wing: { name: 'Wing play', desc: 'Go wide and whip in crosses.' },
  shoot: { name: 'Shoot on sight', desc: 'Have a go from anywhere.' }
};
const MENT = ['Defensive', 'Balanced', 'Attacking'];
const DRILLS = [
  { id: 'rondo', name: 'Rondo circles', style: 'short', st: { pas: 1 }, txt: 'Keep-ball in tight squares.' },
  {
    id: 'long',
    name: 'Over the top',
    style: 'direct',
    st: { pas: 0.6, pac: 0.6 },
    txt: 'Long diagonals and runs in behind.'
  },
  {
    id: 'cross',
    name: 'Crossing & heading',
    style: 'wing',
    st: { pac: 0.6, pas: 0.6 },
    txt: 'Overlaps, crosses, attack the box.'
  },
  {
    id: 'shoot',
    name: 'Shooting gallery',
    style: 'shoot',
    st: { sho: 1 },
    txt: 'Volleys, finesse, long efforts.'
  },
  {
    id: 'press',
    name: 'Press & tackle',
    style: null,
    st: { tac: 1, str: 0.5 },
    txt: 'Win it back, all together.'
  },
  {
    id: 'drib',
    name: 'Cones & gym',
    style: null,
    st: { drb: 0.8, str: 0.6 },
    txt: 'Close control, then the weights room.'
  },
  { id: 'rest', name: 'Rest day', style: null, st: {}, txt: 'Ice baths and a team lunch.' }
];
const SN = {
  pac: 'pace',
  sho: 'shooting',
  pas: 'passing',
  tac: 'tackling',
  sta: 'stamina',
  drb: 'dribbling',
  str: 'strength',
  gk: 'goalkeeping'
};
