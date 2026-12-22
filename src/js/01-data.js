/* names by nationality: first and last names stay from the same country. w = how common in the league */
const words = t => t.split(' ').map(x => x.replace('_', ' ')); /* de_Vries is one name */
const NATIONS = [
  {
    c: 'ENG',
    n: 'English',
    w: 30,
    f: words(
      'Alf Bram Dex Eli Finn Gus Hal Jem Kit Lou Ned Pip Rex Sol Tam Wes Zed Dan Alfie Archie Ben Charlie Danny Eddie Freddie George Harry Jack Jamie Joe Kieran Lewis Liam Mason Ollie Reece Ryan Sam Tom Tyler Adam Alex Arthur Barney Billy Bobby Callum Cole Connor Curtis Darren Dean Declan Dominic Elliot Ethan Frank Fred Gary Glen Grant Howard Isaac Jake Jason Jay Joel Josh Jude Karl Keith Kyle Lee Leo Luke Mark Marlon Martin Matt Max Mick Nathan Neil Nick Noah Owen Paul Perry Pete Phil Ralph Ray Ricky Rob Robbie Rowan Scott Sean Shaun Sid Simon Stan Steve Stevie Ted Terry Toby Tony Vince Will Zach'
    ),
    l: words(
      'Pebble Hollis Marsh Crane Fairley Gage Quill Rook Sutter Vale Wren Yarrow Bly Ashby Penn Lowe Mott Tully Birch Kemp Frith Oakes Pike Thorne Huxley Moss Ferris Lark Dyer Nash Sallow Brook Cobb Haze Ives Jory Keel Barlow Cartwright Dawes Eccles Fenwick Gilbey Hartley Inskip Jessop Kettle Lumb Midgley Nuttall Ormerod Pickles Ramsbottom Shuttleworth Thwaite Uttley Whitworth Bagshaw Clegg Dobbs Entwistle Fothergill Greenhalgh Hobbs Ackroyd Butterworth Abbott Alcott Allbright Appleby Arkwright Armitage Atherton Bancroft Barclay Barker Barnaby Barraclough Bateman Beckford Bellamy Bentley Birtwistle Blackwood Blakeley Boothroyd Bradley Braithwaite Bramwell Brearley Briggs Brockway Bromley Buckley Burgess Burrows Calloway Capper Carver Caulfield Chadwick Chilton Clayton Clifton Colley Copley Cotterill Crabtree Crawley Crossley Cutler Dalby Darnell Denham Dobson Drake Dudley Earnshaw Eastwood Eckersley Edgerton Ellwood Elsworth Everett Fairbrother Farnworth Fawcett Fielding Fletcher Foxton Garside Gilmour Goddard Goodall Gosling Grimshaw Hacking Haigh Hallam Hampson Hardcastle Hargreaves Haslam Hawthorne Heaton Hebden Hepworth Hibbert Higson Hindle Hobson Hodgkin Holroyd Hopwood Horrocks Hurst Ingham Jagger Jarvis Kellett Kendrick Kershaw Kilburn Kirkham Langley Latham Leach Leighton Lister Lockwood Longden Lumley Mallinson Marsden Mather Mayhew Melling Metcalfe Millward Mosley Naylor Newsome Ogden Oldroyd Paget Parkin Pemberton Pickering Pilkington Plumridge Prestwich Radcliffe Rainford Ramsden Redfern Ridley Rigby Rothwell Rowbotham Rushton Sagar Scholfield Seddon Shackleton Sharples Shelley Skelton Slater Smedley Spedding Stafford Stanworth Stockdale Sugden Sutcliffe Swindells Tattersall Thackray Thornton Tindall Townley Tranter Tunstall Turnbull Unsworth Wadsworth Wakefield Walmsley Warburton Wardle Weatherby Westwood Whitehead Widdop Winstanley Woodcock Wragg Yates'
    )
  },
  {
    c: 'SCO',
    n: 'Scottish',
    w: 6,
    f: words(
      'Alasdair Callum Craig Duncan Euan Fraser Hamish Iain Kenny Lachlan Murdo Ross Rory Stuart Gregor Angus Blair Bruce Cameron Colin Dougie Ewan Gordon Greig Jock Keir Logan Malcolm Neil Rab Sandy Struan'
    ),
    l: words(
      'MacLeod McTavish Drummond Cairns Buchanan Ferguson Gillies Kerr Lennox Munro Ramsay Sinclair Urquhart Galloway McAllister Baird Rennie Strachan Abernethy Armstrong Balfour Beattie Carmichael Cochrane Colquhoun Crichton Dalgleish Dunlop Farquhar Forsyth Fyfe Geddes Guthrie Haldane Inglis Jardine Kinnaird Laidlaw Logie MacAskill MacInnes MacPhail McBride McCulloch McGregor McKechnie McLaren Menzies Moffat Paterson Petrie Rutherford Struthers Tulloch Wishart'
    )
  },
  {
    c: 'IRL',
    n: 'Irish',
    w: 5,
    f: words(
      'Aidan Cathal Ciaran Conor Darragh Eoin Fergal Niall Oisin Padraig Ronan Seamus Tadhg Cormac Brendan Cian Colm Daithi Declan Diarmuid Donal Eamon Finbar Kevin Lorcan Micheal Paddy Ruairi Shane'
    ),
    l: words(
      "O'Leary Brennan Doyle Fahey Gallagher Keane Lynch Mulligan Nolan Quinlan Regan Sheehan Tierney Duffy Hegarty Carmody Breen Byrne Cassidy Coughlan Cullinane Curran Delaney Dempsey Devlin Farrelly Flanagan Fogarty Gilligan Halloran Hennessy Kavanagh Keaveney Kinsella Lonergan Madden McGrath McHugh Moran Moriarty O'Dowd O'Hara O'Shea Phelan Rafferty Scanlon Sweeney Twomey"
    )
  },
  {
    c: 'WAL',
    n: 'Welsh',
    w: 4,
    f: words(
      'Aled Bryn Dafydd Emyr Gareth Huw Iwan Rhys Steffan Gethin Owain Alun Ceri Dylan Elis Geraint Gwyn Idris Ieuan Llyr Morgan Osian Sion Tomos'
    ),
    l: words(
      'Pritchard Bowen Griffiths Llewellyn Prosser Vaughan Gwilym Probert Meredith Powell Jenkin Beddoe Bevan Cadwallader Craddock Eynon Gethin Gittins Gower Hopkin Howell Hughes Lloyd Maddocks Morgan Mostyn Parry Penry Pugh Rosser Tudor Watkin Wynne'
    )
  },
  {
    c: 'NED',
    n: 'Dutch',
    w: 6,
    f: words(
      'Bram Daan Joost Kees Lars Luuk Niels Ruud Sem Thijs Wout Jelle Stijn Bas Gijs Teun Arjen Daley Dirk Frank Guus Jaap Jeroen Joris Koen Marten Mees Pim Robin Sander Tijn Wessel'
    ),
    l: words(
      'de_Vries Bakker Visser Smit Mulder Bosman Hendriks van_Dam Kuipers Dekker Brouwer Wolters de_Graaf Vos Postma Huisman van_Leeuwen Koster Schouten Timmer Aalbers Beekman Blom Boersma van_Beek Dijkstra Driessen Evers Geerts Groen Hoekstra Jansen Jonker Kok Kramer Lammers Maas Meijer Molenaar Peeters Prins Roos Scholten Sluis Snijders Terpstra Veenstra Verbeek Verhoef van_Vliet Westra Willems Zijlstra Zwart'
    )
  },
  {
    c: 'FRA',
    n: 'French',
    w: 6,
    f: words(
      'Antoine Bastien Clément Damien Étienne Florian Hugo Julien Loïc Mathis Nathan Rémi Théo Yannick Lucas Maxime Adrien Baptiste Benoît Cédric Corentin Dorian Émile Fabien Gaël Jérémy Kévin Léo Mathieu Olivier Quentin Romain Sébastien Tristan Valentin'
    ),
    l: words(
      'Lefèvre Moreau Girard Bonnet Dupuis Fournier Garnier Lambert Marchand Rousseau Vasseur Perrin Chevalier Brunet Faure Leclerc Aubert Barbier Baudry Berger Besson Blanchard Boucher Carpentier Charpentier Colin Delmas Dumont Ferrand Gauthier Guérin Hamel Jacquet Lacroix Langlois Lebrun Legrand Lemaire Mallet Masson Mercier Morel Noël Pasquier Petit Picard Renaud Rivière Roussel Tessier Vidalin'
    )
  },
  {
    c: 'ESP',
    n: 'Spanish',
    w: 5,
    f: words(
      'Álvaro Iker Javi Pablo Sergio Unai Dani Rubén Marcos Adrián Íñigo Borja Nacho Aitor Alejandro Carlos Diego Gorka Hugo Iván Jorge Lucas Manu Mikel Óscar Raúl Santi Víctor'
    ),
    l: words(
      'Navarro Ortega Castillo Iglesias Medina Herrero Rubio Soler Garrido Prieto Ibáñez Aranda Vidal Lozano Aguirre Alonso Arroyo Bravo Calvo Cortés Crespo Domínguez Echeverría Esteban Ferrer Fuentes Gallardo Gil Izquierdo Lara Marín Molina Montero Núñez Olmos Pascual Peña Quintana Redondo Robles Salinas Santana Sanz Serrano Tapia Vega Zamora'
    )
  },
  {
    c: 'POR',
    n: 'Portuguese',
    w: 3,
    f: words(
      'Tiago Rui Nuno Duarte Gonçalo Vasco Bruno Diogo Hélder Rafael André Bernardo David Fábio Francisco João Luís Pedro Ricardo Rúben Simão Tomás'
    ),
    l: words(
      'Fonseca Carvalho Moura Pinheiro Teixeira Barros Correia Antunes Magalhães Simões Abreu Almeida Baptista Borges Brito Cabral Coelho Cruz Esteves Figueira Gaspar Guerreiro Leitão Lopes Machado Marques Matos Neves Nogueiro Paiva Queirós Salgado Sequeira Tavares Vaz'
    )
  },
  {
    c: 'BRA',
    n: 'Brazilian',
    w: 4,
    f: words(
      'Thiago Caio Davi Igor Leandro Marcelo Matheus Renan Vinícius Wellington Gabriel Juninho Alan Alex Bruno Cássio Danilo Éder Fábio Gilson Jefferson Lucas Luan Paulo Rodrigo Wesley'
    ),
    l: words(
      'Siqueira Andrade Bezerra Cardoso Damasceno Freitas Lacerda Nogueira Rocha Vieira Azevedo Campos Amaral Barbosa Batista Braga Brandão Camargo Coutinho Dantas Dias Duarte Farias Guimarães Leite Macedo Maciel Meireles Mendonça Moraes Moreira Pacheco Peixoto Pereira Pinto Queiroz Ramalho Teles Toledo Xavier'
    )
  },
  {
    c: 'ITA',
    n: 'Italian',
    w: 4,
    f: words(
      'Alessandro Davide Federico Gianluca Lorenzo Marco Matteo Niccolò Riccardo Tommaso Simone Alberto Andrea Antonio Christian Daniele Emanuele Fabio Filippo Francesco Giacomo Jacopo Luca Michele Paolo Pietro Stefano'
    ),
    l: words(
      "Bianchi Colombo Esposito Ferrara Galli Marchetti Pellegrini Rinaldi Santoro Vitale Barone Caruso Amato Basile Battaglia Bellini Benedetti Bernardi Caputo Conti Costa D'Angelo De_Santis Fabbri Farina Fiore Gentile Giordano Grasso Greco Guerra Leone Longo Lombardi Mariani Martini Messina Monti Morelli Negri Orlando Palmieri Ricci Rizzo Serra Silvestri Testa Valentini Villa"
    )
  },
  {
    c: 'GER',
    n: 'German',
    w: 4,
    f: words(
      'Jonas Lukas Felix Moritz Niklas Tobias Florian Jannik Henrik Kai Lennart Andreas Bastian Christoph Dennis Fabian Jan Julian Kevin Leon Marcel Maximilian Philipp Sebastian Timo Tom'
    ),
    l: words(
      'Brandt Hoffmann Krämer Lehmann Neumann Richter Schäfer Vogel Wagner Zimmermann Kessler Brückner Albrecht Arnold Bauer Baumann Becker Böhm Busch Dietrich Ebert Engel Fischer Franke Friedrich Graf Günther Haas Hahn Hartmann Heinrich Herrmann Jäger Kaiser Keller Koch Köhler Krause Krüger Lorenz Ludwig Maier Möller Otto Pohl Roth Sauer Schreiber Schubert Seidel Sommer Stein Voigt Weber Winkler Ziegler'
    )
  },
  {
    c: 'SCA',
    n: 'Scandinavian',
    w: 4,
    f: words(
      'Anders Björn Erik Henrik Jesper Magnus Oskar Rasmus Sindre Viktor Mikkel Aksel Andreas Christoffer Emil Fredrik Gustav Håkon Jonas Kasper Lasse Mads Morten Ola Søren Stian'
    ),
    l: words(
      'Lindqvist Halvorsen Nyström Bergström Eriksen Dahl Haugen Kjær Sandberg Øverby Lund Holm Aalto Andersson Berglund Blomqvist Bakke Christensen Danielsen Ekström Engström Falk Forsberg Gundersen Hedlund Hagen Isaksson Jakobsen Karlsen Knudsen Larsen Lindgren Lundgren Madsen Moberg Nygård Olsen Rasmussen Rønning Sjöberg Solberg Strand Sundström Svendsen Thorsen Vestergaard Wallin'
    )
  },
  {
    c: 'POL',
    n: 'Polish',
    w: 3,
    f: words(
      'Bartosz Jakub Kacper Krystian Mateusz Paweł Piotr Szymon Tomasz Wojciech Adam Damian Dawid Grzegorz Kamil Karol Łukasz Maciej Marcin Michał Patryk Przemek Rafał'
    ),
    l: words(
      'Nowak Kowalczyk Wiśniewski Zieliński Szymański Woźniak Kaczmarek Grabowski Pawlak Sobczak Adamczyk Baran Borkowski Chmielewski Czarnecki Duda Gajewski Górski Jankowski Jaworski Kamiński Kowalski Kubiak Lis Majewski Malinowski Mazur Michalak Olszewski Ostrowski Pawłowski Sikora Stępień Sikorski Walczak Wilk Wróbel Zając Zalewski'
    )
  },
  {
    c: 'NGA',
    n: 'Nigerian',
    w: 4,
    f: words(
      'Chidi Emeka Ikenna Kelechi Obinna Tunde Segun Ayo Femi Uche Sola Abiola Chinedu Daniel Dele Emmanuel Ifeanyi John Kayode Samuel Victor Wale'
    ),
    l: words(
      'Okafor Adeyemi Eze Nwosu Okonkwo Balogun Adebayo Obi Ogunleye Chukwu Afolabi Nnamdi Abiodun Adeleke Adeniyi Akande Akinola Aluko Amadi Anyanwu Ayodele Babatunde Bello Chukwuma Danjuma Ekong Ibe Igwe Ikpeme Iwu Lawal Mbakwe Musa Nwachukwu Nwankwo Odion Okeke Okoro Okoye Oladipo Olawale Onyeka Osagie Sanusi Uzoma'
    )
  },
  {
    c: 'GHA',
    n: 'Ghanaian',
    w: 3,
    f: words(
      'Kwame Kofi Kwabena Yaw Kojo Kwesi Nana Fiifi Abdul Daniel Edwin Emmanuel Felix Isaac Joseph Richard Samuel'
    ),
    l: words(
      'Mensah Owusu Boateng Asante Appiah Ofori Darko Agyeman Badu Tetteh Acheampong Addo Adjei Afful Amoah Ampofo Ansah Antwi Arthur Asamoah Baidoo Bonsu Danso Donkor Frimpong Gyamfi Koomson Kyei Nkansah Nyarko Opoku Osei Otoo Quaye Sarpong Yeboah'
    )
  },
  {
    c: 'SEN',
    n: 'Senegalese',
    w: 2,
    f: words(
      'Moussa Cheikh Ibrahima Mamadou Ousmane Pape Lamine Abdou Aliou Boubacar El-Hadji Habib Idrissa Mbaye Modou Omar Souleymane'
    ),
    l: words(
      'Diallo Ndiaye Sarr Faye Gueye Diop Mbaye Cissé Sow Badiane Badji Camara Coly Diagne Diatta Diedhiou Dieng Diouf Fall Gassama Kane Mendy Ndao Ndour Niang Seck Sagna Samb Sonko Thiam Touré Wade'
    )
  },
  {
    c: 'JPN',
    n: 'Japanese',
    w: 2,
    f: words(
      'Haruto Kenta Ryo Daichi Takumi Yuto Sota Kaito Hayato Hiroki Ken Kosuke Ren Riku Shota Shun Taiga Yuki'
    ),
    l: words(
      'Takahashi Watanabe Kobayashi Yamamoto Nakamura Matsuda Ishikawa Fujita Abe Endo Fukuda Goto Hashimoto Hayashi Ikeda Inoue Ito Kato Kimura Kondo Maeda Morita Murakami Nakajima Nishimura Ogawa Okada Ono Saito Sakamoto Sasaki Shimizu Suzuki Tanaka Ueda Yamada Yoshida'
    )
  },
  {
    c: 'USA',
    n: 'American',
    w: 2,
    f: words(
      'Brandon Cody Dalton Garrett Logan Tanner Wyatt Colby Austin Bryce Chase Drew Hunter Jordan Landon Mason Parker Trevor Zack'
    ),
    l: words(
      'Callahan Whitaker Bradshaw Sorensen McKinney Holloway Dunbar Prescott Beckett Boone Bridger Colburn Crockett Dawson Delgado Ellison Fairbanks Garner Hendricks Kendall Langford Mercer Montoya Nolen Pierce Ramirez Reddick Sawyer Shepard Stratton Tillman Vance Walden Weston'
    )
  },
  {
    c: 'BEL',
    n: 'Belgian',
    w: 3,
    f: words('Arne Axel Dries Jelle Jens Kobe Louis Matthias Maxim Pieter Senne Siebe Thibault Yari'),
    l: words(
      'Claes Coppens De_Clercq De_Smet Desmet Dhondt Goossens Hermans Lambrechts Leemans Maes Martens Michiels Pauwels Segers Thys Van_Damme Verhaegen Vermeulen Wauters Wouters'
    )
  },
  {
    c: 'CRO',
    n: 'Croatian',
    w: 2,
    f: words('Ante Borna Dino Domagoj Filip Goran Ivan Josip Luka Marko Mario Mislav Nikola'),
    l: words(
      'Babić Barišić Blažević Bošnjak Grgić Horvat Jurić Knežević Lovrić Marić Matić Novak Pavlović Perković Petrović Radić Šarić Tomić Vuković'
    )
  },
  {
    c: 'TUR',
    n: 'Turkish',
    w: 2,
    f: words('Ali Baran Berk Burak Can Emre Kaan Kerem Mert Okan Onur Ozan Umut Yusuf'),
    l: words(
      'Aksoy Aslan Aydin Bulut Çelik Demir Doğan Erdem Kaplan Karaca Keskin Kiliç Korkmaz Koç Öztürk Polat Şahin Tekin Yildiz Yilmaz'
    )
  },
  {
    c: 'MAR',
    n: 'Moroccan',
    w: 2,
    f: words('Achraf Amine Anas Ayoub Bilal Hamza Ilias Karim Mehdi Nabil Nassim Othmane Reda Yassine'),
    l: words(
      'Alaoui Amrani Bennani Benali Bouzid Chaoui El_Fassi El_Idrissi Haddad Hamdaoui Kabbaj Lahlou Mansouri Naciri Ouali Rahmani Saidi Tahiri Tazi Ziani'
    )
  },
  {
    c: 'ARG',
    n: 'Argentine',
    w: 2,
    f: words(
      'Agustín Ariel Emiliano Ezequiel Facundo Franco Gastón Joaquín Lautaro Matías Nahuel Nicolás Ramiro Santiago'
    ),
    l: words(
      'Acosta Benítez Bustos Cabrera Correa Escobar Ferreyra Figueroa Godoy Ledesma Leiva Maidana Miranda Ojeda Peralta Quiroga Ríos Roldán Sosa Villalba'
    )
  },
  {
    c: 'KOR',
    n: 'South Korean',
    w: 1,
    f: words('Dong-hyun Hyun-woo Jae-sung Ji-ho Jin-su Min-jun Seung-ho Sung-min Tae-yang Young-jae'),
    l: words('Baek Choi Han Hwang Jang Jeong Jung Kang Kwon Lim Moon Noh Oh Seo Shin Yoon')
  },
  {
    c: 'JAM',
    n: 'Jamaican',
    w: 2,
    f: words('Andre Dwayne Garfield Jermaine Kemar Leon Marlon Omar Oneil Ricardo Shamar Tyrone'),
    l: words(
      'Anglin Barrett Blackburn Bogle Brissett Bryan Campbell Clarke Dacres Forrester Francis Gayle Gordon Grandison Lawes McKenzie Myrie Pinnock Samuels Whyte Wint'
    )
  }
];
const SKIN = ['#f1c7a3', '#e0ac85', '#c68863', '#a1663f', '#7a4a2b', '#f6d5b8', '#b87a4e', '#5c3822'];
/* dark tones first: hairFor() gives darker skin darker hair, with now and then an exception */
const HAIR = [
  '#1a1a1a',
  '#1f1714',
  '#2b1d14',
  '#3b2618',
  '#5a3a22',
  '#7a4e2a',
  '#8a3b1f',
  '#a87b45',
  '#c58b3c',
  '#c4622d',
  '#e8d27a'
];
const FAIR = ['#f1c7a3', '#e0ac85', '#f6d5b8'];
const hairFor = (skin, r) =>
  HAIR[Math.floor(Math.pow(r, FAIR.includes(skin) ? 1 : 2.4) * (FAIR.includes(skin) ? HAIR.length : 7))];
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
/* where the other clubs play */
const GROUND_OF = {
  'Mossbank Rovers': 'Mossbank Road',
  'Harbour Gulls': 'The Quayside',
  'Kiln Street': 'Kiln Street Ground',
  'Dunmore Athletic': 'Dunmore Park',
  'Bramble United': 'Hedge End',
  Copperfield: 'Smelter Lane',
  Northpoint: 'Lighthouse Road',
  'Saltmarsh Town': 'The Causeway',
  'Ravensford City': 'Ravensford Stadium',
  Alderwick: 'Forge Park',
  'Penhallow Albion': 'Albion Park',
  'Thornbury Vale': 'Vale Road',
  'Copse Corinthians': 'The Copse',
  'Tannery Town': 'Hide Lane',
  'Saltworks Athletic': 'Panhouse Field',
  'Old Quarry': 'Quarry Bottom',
  'Bridge Rovers': 'Under the Arches',
  'Millpond Wanderers': 'The Weir',
  'Ferry Lane': 'Ferry Lane Ground',
  "Hatter's End": 'Felt Mill Field'
};
const groundOf = T => T.ground || GROUND_OF[T.name] || 'their own ground';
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
