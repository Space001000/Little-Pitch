/* names by nationality: first and last names stay from the same country. w = how common in the league */
const NATIONS = [
  {
    c: 'ENG',
    n: 'English',
    w: 30,
    f: 'Alf Bram Dex Eli Finn Gus Hal Jem Kit Lou Ned Pip Rex Sol Tam Wes Zed Dan Alfie Archie Ben Charlie Danny Eddie Freddie George Harry Jack Jamie Joe Kieran Lewis Liam Mason Ollie Reece Ryan Sam Tom Tyler'.split(
      ' '
    ),
    l: 'Pebble Hollis Marsh Crane Fairley Gage Quill Rook Sutter Vale Wren Yarrow Bly Ashby Penn Lowe Mott Tully Birch Kemp Frith Oakes Pike Thorne Huxley Moss Ferris Lark Dyer Nash Sallow Brook Cobb Haze Ives Jory Keel Barlow Cartwright Dawes Eccles Fenwick Gilbey Hartley Inskip Jessop Kettle Lumb Midgley Nuttall Ormerod Pickles Ramsbottom Shuttleworth Thwaite Uttley Whitworth Bagshaw Clegg Dobbs Entwistle Fothergill Greenhalgh Hobbs Ackroyd Butterworth'.split(
      ' '
    )
  },
  {
    c: 'SCO',
    n: 'Scottish',
    w: 6,
    f: 'Alasdair Callum Craig Duncan Euan Fraser Hamish Iain Kenny Lachlan Murdo Ross Rory Stuart Gregor Angus'.split(
      ' '
    ),
    l: 'MacLeod McTavish Drummond Cairns Buchanan Ferguson Gillies Kerr Lennox Munro Ramsay Sinclair Urquhart Galloway McAllister Baird Rennie Strachan'.split(
      ' '
    )
  },
  {
    c: 'IRL',
    n: 'Irish',
    w: 5,
    f: 'Aidan Cathal Ciaran Conor Darragh Eoin Fergal Niall Oisin Padraig Ronan Seamus Tadhg Cormac'.split(
      ' '
    ),
    l: "O'Leary Brennan Doyle Fahey Gallagher Keane Lynch Mulligan Nolan Quinlan Regan Sheehan Tierney Duffy Hegarty Carmody".split(
      ' '
    )
  },
  {
    c: 'WAL',
    n: 'Welsh',
    w: 4,
    f: 'Aled Bryn Dafydd Emyr Gareth Huw Iwan Rhys Steffan Gethin Owain'.split(' '),
    l: 'Pritchard Bowen Griffiths Llewellyn Prosser Vaughan Gwilym Probert Meredith Powell Jenkin'.split(' ')
  },
  {
    c: 'NED',
    n: 'Dutch',
    w: 6,
    f: 'Bram Daan Joost Kees Lars Luuk Niels Ruud Sem Thijs Wout Jelle Stijn Bas Gijs Teun'.split(' '),
    l: 'de_Vries Bakker Visser Smit Mulder Bosman Hendriks van_Dam Kuipers Dekker Brouwer Wolters de_Graaf Vos Postma Huisman van_Leeuwen Koster Schouten Timmer'
      .split(' ')
      .map(x => x.replace('_', ' '))
  },
  {
    c: 'FRA',
    n: 'French',
    w: 6,
    f: 'Antoine Bastien Clément Damien Étienne Florian Hugo Julien Loïc Mathis Nathan Rémi Théo Yannick Lucas Maxime'.split(
      ' '
    ),
    l: 'Lefèvre Moreau Girard Bonnet Dupuis Fournier Garnier Lambert Marchand Rousseau Vasseur Perrin Chevalier Brunet Faure Leclerc'.split(
      ' '
    )
  },
  {
    c: 'ESP',
    n: 'Spanish',
    w: 5,
    f: 'Álvaro Iker Javi Pablo Sergio Unai Dani Rubén Marcos Adrián Íñigo Borja Nacho'.split(' '),
    l: 'Navarro Ortega Castillo Iglesias Medina Herrero Rubio Soler Garrido Prieto Ibáñez Aranda Vidal Lozano'.split(
      ' '
    )
  },
  {
    c: 'POR',
    n: 'Portuguese',
    w: 3,
    f: 'Tiago Rui Nuno Duarte Gonçalo Vasco Bruno Diogo Hélder Rafael'.split(' '),
    l: 'Fonseca Carvalho Moura Pinheiro Teixeira Barros Correia Antunes Magalhães Simões'.split(' ')
  },
  {
    c: 'BRA',
    n: 'Brazilian',
    w: 4,
    f: 'Thiago Caio Davi Igor Leandro Marcelo Matheus Renan Vinícius Wellington Gabriel Juninho'.split(' '),
    l: 'Siqueira Andrade Bezerra Cardoso Damasceno Freitas Lacerda Nogueira Rocha Vieira Azevedo Campos'.split(
      ' '
    )
  },
  {
    c: 'ITA',
    n: 'Italian',
    w: 4,
    f: 'Alessandro Davide Federico Gianluca Lorenzo Marco Matteo Niccolò Riccardo Tommaso Simone'.split(' '),
    l: 'Bianchi Colombo Esposito Ferrara Galli Marchetti Pellegrini Rinaldi Santoro Vitale Barone Caruso'.split(
      ' '
    )
  },
  {
    c: 'GER',
    n: 'German',
    w: 4,
    f: 'Jonas Lukas Felix Moritz Niklas Tobias Florian Jannik Henrik Kai Lennart'.split(' '),
    l: 'Brandt Hoffmann Krämer Lehmann Neumann Richter Schäfer Vogel Wagner Zimmermann Kessler Brückner'.split(
      ' '
    )
  },
  {
    c: 'SCA',
    n: 'Scandinavian',
    w: 4,
    f: 'Anders Björn Erik Henrik Jesper Magnus Oskar Rasmus Sindre Viktor Mikkel'.split(' '),
    l: 'Lindqvist Halvorsen Nyström Bergström Eriksen Dahl Haugen Kjær Sandberg Øverby Lund Holm'.split(' ')
  },
  {
    c: 'POL',
    n: 'Polish',
    w: 3,
    f: 'Bartosz Jakub Kacper Krystian Mateusz Paweł Piotr Szymon Tomasz Wojciech'.split(' '),
    l: 'Nowak Kowalczyk Wiśniewski Zieliński Szymański Woźniak Kaczmarek Grabowski Pawlak Sobczak'.split(' ')
  },
  {
    c: 'NGA',
    n: 'Nigerian',
    w: 4,
    f: 'Chidi Emeka Ikenna Kelechi Obinna Tunde Segun Ayo Femi Uche Sola'.split(' '),
    l: 'Okafor Adeyemi Eze Nwosu Okonkwo Balogun Adebayo Obi Ogunleye Chukwu Afolabi Nnamdi'.split(' ')
  },
  {
    c: 'GHA',
    n: 'Ghanaian',
    w: 3,
    f: 'Kwame Kofi Kwabena Yaw Kojo Kwesi Nana Fiifi'.split(' '),
    l: 'Mensah Owusu Boateng Asante Appiah Ofori Darko Agyeman Badu Tetteh'.split(' ')
  },
  {
    c: 'SEN',
    n: 'Senegalese',
    w: 2,
    f: 'Moussa Cheikh Ibrahima Mamadou Ousmane Pape Lamine Abdou'.split(' '),
    l: 'Diallo Ndiaye Sarr Faye Gueye Diop Mbaye Cissé Sow'.split(' ')
  },
  {
    c: 'JPN',
    n: 'Japanese',
    w: 2,
    f: 'Haruto Kenta Ryo Daichi Takumi Yuto Sota Kaito'.split(' '),
    l: 'Takahashi Watanabe Kobayashi Yamamoto Nakamura Matsuda Ishikawa Fujita'.split(' ')
  },
  {
    c: 'USA',
    n: 'American',
    w: 2,
    f: 'Brandon Cody Dalton Garrett Logan Tanner Wyatt Colby'.split(' '),
    l: 'Callahan Whitaker Bradshaw Sorensen McKinney Holloway Dunbar Prescott'.split(' ')
  }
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
  ],
  /* a fourth slot value is a role: DM holds in front of the back line, AM drifts between the lines */
  '4-4-2 ◆': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.33, 0.5, 'MF', 'DM'],
    [0.44, 0.27, 'MF'],
    [0.44, 0.73, 'MF'],
    [0.56, 0.5, 'MF', 'AM'],
    [0.69, 0.38, 'FW'],
    [0.69, 0.62, 'FW']
  ],
  '4-3-3 DM': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.33, 0.5, 'MF', 'DM'],
    [0.45, 0.3, 'MF'],
    [0.45, 0.7, 'MF'],
    [0.7, 0.16, 'FW'],
    [0.74, 0.5, 'FW'],
    [0.7, 0.84, 'FW']
  ],
  '4-2-3-1': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.35, 0.37, 'MF', 'DM'],
    [0.35, 0.63, 'MF', 'DM'],
    [0.56, 0.5, 'MF', 'AM'],
    [0.64, 0.16, 'FW'],
    [0.74, 0.5, 'FW'],
    [0.64, 0.84, 'FW']
  ],
  '4-1-4-1': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.15, 'DF'],
    [0.18, 0.38, 'DF'],
    [0.18, 0.62, 'DF'],
    [0.2, 0.85, 'DF'],
    [0.33, 0.5, 'MF', 'DM'],
    [0.47, 0.15, 'MF'],
    [0.45, 0.38, 'MF'],
    [0.45, 0.62, 'MF'],
    [0.47, 0.85, 'MF'],
    [0.72, 0.5, 'FW']
  ],
  '3-4-3': [
    [0.04, 0.5, 'GK'],
    [0.2, 0.28, 'DF'],
    [0.18, 0.5, 'DF'],
    [0.2, 0.72, 'DF'],
    [0.42, 0.1, 'MF'],
    [0.4, 0.38, 'MF'],
    [0.4, 0.62, 'MF'],
    [0.42, 0.9, 'MF'],
    [0.68, 0.18, 'FW'],
    [0.72, 0.5, 'FW'],
    [0.68, 0.82, 'FW']
  ]
};
const STYLES = {
  short: { name: 'Tiki-taka', desc: 'Short, patient passing triangles.' },
  direct: { name: 'Direct', desc: 'Balls over the top for runners.' },
  wing: { name: 'Wing play', desc: 'Go wide and whip in crosses.' },
  shoot: { name: 'Shoot on sight', desc: 'Have a go from anywhere.' },
  counter: { name: 'Counter', desc: 'Sit deep, then break fast.' }
};
const MENT = ['Defensive', 'Balanced', 'Attacking'];
const SN = {
  pac: 'pace',
  sho: 'shooting',
  pas: 'passing',
  tac: 'tackling',
  sta: 'stamina',
  drb: 'dribbling',
  tec: 'technique',
  str: 'strength',
  gk: 'goalkeeping',
  ref: 'reflexes',
  rch: 'reach',
  hnd: 'handling',
  dis: 'distribution'
};
