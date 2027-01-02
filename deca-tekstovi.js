// Tekstovi za deo „Svemir“.
//
// SNIMCI GLASA: kad snimiš tekst, stavi audio fajl pored ovog fajla i upiši ga ovde.
// Ključ je oznaka teksta, a vrednost ime fajla. Dugme „Slušaj“ se tada samo pojavi.
//   Planete: 'mars-1', 'mars-2', 'mars-3' (redni broj zanimljivosti)
//   Priče:   'orion-1', 'orion-2' ...     (redni broj strane)
// Primer: const SNIMCI = {'orion-1': 'orion-1.m4a', 'mars-2': 'mars-2.mp3'};
const SNIMCI = {};

// [oznaka, ime, boja pozadine, širina u odnosu na Zemlju, nagib, id na mapi neba, [tri zanimljivosti]]
const D_PLANETE = [
  [
    'sunce',
    'Sunce',
    '#b8400e',
    109,
    7,
    'Sun',
    [
      'Sunce je zvezda! Izgleda veliko samo zato što nam je mnogo bliže od svih drugih zvezda.',
      'U Sunce bi stalo više od milion Zemalja.',
      'Sunčevoj svetlosti treba oko osam minuta da stigne do nas. Važno: nikad ne gledaj pravo u Sunce! Može zauvek da ti ošteti oči, čak i ako ništa ne boli.',
    ],
  ],
  [
    'merkur',
    'Merkur',
    '#4d4a57',
    0.38,
    0,
    'Mercury',
    [
      'Merkur je najmanja planeta. Samo je malo veći od našeg Meseca.',
      'Najbrži je od svih! Obiđe Sunce za samo 88 dana.',
      'Danju je vreo kao rerna, a noću mnogo hladniji od Severnog pola.',
    ],
  ],
  [
    'venera',
    'Venera',
    '#a35a12',
    0.95,
    3,
    'Venus',
    [
      'Venera je najtoplija planeta, toplija čak i od Merkura. Gusti oblaci je greju kao debelo ćebe.',
      'Okreće se naopako! Na Veneri Sunce izlazi na zapadu.',
      'Na Veneri jedan okret oko sebe traje duže nego cela godina.',
    ],
  ],
  [
    'zemlja',
    'Zemlja',
    '#0c4f8c',
    1,
    23,
    null,
    [
      'Ovo je naša kuća! Jedina planeta za koju znamo da na njoj neko živi.',
      'Skoro cela je plava, jer je prekriva voda.',
      'Dok ovo čitaš, Zemlja juri oko Sunca. Svake sekunde pređe 30 kilometara!',
    ],
  ],
  [
    'mesec',
    'Mesec',
    '#343b57',
    0.27,
    6,
    'Moon',
    [
      'Na Mesecu bi skok bio šest puta viši nego na Zemlji.',
      'Tamo nema vetra, pa su otisci stopala astronauta još uvek tu.',
      'Mesec nam uvek pokazuje istu stranu. Drugu su ljudi prvi put videli tek pomoću svemirske letelice.',
    ],
  ],
  [
    'mars',
    'Mars',
    '#8f2f14',
    0.53,
    25,
    'Mars',
    [
      'Mars je crven zato što je njegova prašina zarđala, kao stari ekser.',
      'Na Marsu je planina više od dva puta viša od najviše planine na Zemlji.',
      'Tamo se voze roboti sa Zemlje i šalju nam slike. A zalazak Sunca na Marsu je plav!',
    ],
  ],
  [
    'jupiter',
    'Jupiter',
    '#8a4a24',
    11.2,
    3,
    'Jupiter',
    [
      'Jupiter je najveća planeta. U njega bi stalo više od hiljadu Zemalja!',
      'Vidiš li crvenu pegu? To je oluja veća od cele Zemlje.',
      'Ogroman je, a vrti se najbrže. Dan na Jupiteru traje samo oko deset sati.',
    ],
  ],
  [
    'saturn',
    'Saturn',
    '#7a5a1c',
    9.4,
    20,
    'Saturn',
    [
      'Saturnovi prstenovi su od leda i kamenja. Neki komadi su kao zrno peska, a neki kao kuća.',
      'Saturn je toliko lagan da bi plutao u vodi. Samo nema toliko velike kade!',
      'Saturn ima više od dvesta meseca.',
    ],
  ],
  [
    'uran',
    'Uran',
    '#0c6e78',
    4,
    82,
    'Uranus',
    [
      'Uran se kotrlja oko Sunca na boku, kao lopta.',
      'U njegovim oblacima je gas koji smrdi na pokvarena jaja. Fuj!',
      'I Uran ima prstenove, ali su tamni i tanki, pa se teško vide.',
    ],
  ],
  [
    'neptun',
    'Neptun',
    '#1c37a8',
    3.9,
    28,
    'Neptune',
    [
      'Na Neptunu duvaju najjači vetrovi, brži od aviona.',
      'Toliko je daleko da mu jedan krug oko Sunca traje 165 godina.',
      'Naučnici su prvo izračunali gde bi Neptun trebalo da bude, pa ga tek onda našli teleskopom.',
    ],
  ],
];

// [oznaka, sazvežđe, naslov, boja, [strane]]
const D_PRICE = [
  [
    'orion',
    'Ori',
    'Orion i mala škorpija',
    '#17307a',
    [
      'Davno je živeo lovac Orion. Bio je ogroman i hrabar, ali i pomalo hvalisav.',
      '„Nema životinje koju ja ne mogu da ulovim!“ vikao je na sav glas. To je čula Geja, majka Zemlja, i naljutila se.',
      'Poslala je na njega jednu malu škorpiju. Orion se nije plašio ni lava ni medveda, ali od nje je morao da beži.',
      'Zevs ih je oboje stavio na nebo, i to na suprotne strane. Kad Škorpija izađe, Orion se sakrije.',
      'Zato Oriona gledamo zimi, a Škorpiju leti. Traži tri zvezde u nizu. To je Orionov pojas!',
    ],
  ],
  [
    'medved',
    'UMa',
    'Zašto medvedi imaju dugačak rep',
    '#0d4b4a',
    [
      'Kalista je bila devojka koja je volela šumu. Imala je sina po imenu Arkad.',
      'Boginja Hera je bila ljubomorna, pa je Kalistu pretvorila u veliku medvedicu.',
      'Godinama kasnije Arkad je u šumi sreo medvedicu. Nije znao da mu je to mama!',
      'Zevs je brzo i njega pretvorio u medvedića. Uhvatio ih je oboje za rep i zavitlao na nebo.',
      'Od tog zavitlavanja su im se repovi izdužili. Sada su to Veliki i Mali medved, zajedno zauvek.',
    ],
  ],
  [
    'kasiopeja',
    'Cas',
    'Kraljica koja se hvalila',
    '#6b1d52',
    [
      'Kasiopeja je bila kraljica koja je po ceo dan gledala svoje ogledalo.',
      '„Ja sam lepša od svih morskih vila!“ rekla je jednog dana.',
      'Morske vile su se uvredile i požalile se Posejdonu, bogu mora.',
      'Posejdon ju je zato stavio na nebo, zajedno sa prestolom. Dok se nebo okreće, ona pola vremena visi naglavačke!',
      'Traži pet zvezda koje liče na slovo W. Kad se kraljica prevrne, to je slovo M.',
    ],
  ],
  [
    'persej',
    'Per',
    'Persej spasava Andromedu',
    '#7a2c14',
    [
      'Princeza Andromeda bila je u nevolji. Iz mora je po nju išlo ogromno čudovište.',
      'Baš tada je naišao junak Persej. Imao je krilate sandale i torbu, a u njoj strašnu tajnu.',
      'U torbi je bila glava Meduze. Ko god je pogleda, pretvori se u kamen!',
      '„Zatvori oči!“ viknuo je Andromedi i otvorio torbu. Čudovište se skamenilo.',
      'Persej i Andromeda su se venčali. I danas stoje jedno pored drugog na nebu.',
    ],
  ],
  [
    'pegaz',
    'Peg',
    'Pegaz, konj sa krilima',
    '#2b4a9c',
    [
      'Pegaz je bio beli konj sa velikim krilima. Leteo je brže od vetra.',
      'Gde god bi udario kopitom, iz zemlje je potekao izvor.',
      'Mladić Belerofont ga je pripitomio zlatnim uzdama. Zajedno su pobedili Himeru, zver koja bljuje vatru.',
      'Belerofont se posle uobrazio i hteo da odleti do bogova. Pegaz ga je zbacio i nastavio sam.',
      'Tako je Pegaz stigao na nebo. Traži veliki kvadrat od četiri zvezde, to je njegovo telo.',
    ],
  ],
  [
    'labud',
    'Cyg',
    'Labud, najbolji drug',
    '#0a5a72',
    [
      'Kikno i Faeton bili su najbolji drugovi. Faeton je bio sin boga Sunca.',
      'Jednog dana Faeton je tajno uzeo tatine sunčane kočije. Konji su podivljali, a on je pao u duboku reku.',
      'Kikno je skočio za njim. Ronio je i ronio, danima, i tražio svog druga.',
      'Bogove je ganulo koliko voli prijatelja. Pretvorili su ga u labuda, da može da roni koliko hoće.',
      'Sada leti preko Mlečnog puta, raširenih krila. Najlepše se vidi leti, visoko iznad glave.',
    ],
  ],
  [
    'lira',
    'Lyr',
    'Orfejeva čarobna lira',
    '#4a2a7c',
    [
      'Orfej je svirao liru tako lepo da su i lavovi legli da slušaju.',
      'Drveće se naginjalo ka njemu, a reke su zastajale da ne prave buku.',
      'Kad je izgubio svoju Euridiku, svirao je toliko tužno da su i kamenčići zaplakali.',
      'Posle njega niko nije umeo tako da svira. Zato je Zevs njegovu liru sačuvao među zvezdama.',
      'Lira je mala, ali ima sjajnu zvezdu Vegu. Nju lako nađeš leti, skoro iznad glave.',
    ],
  ],
  [
    'delfin',
    'Del',
    'Delfin koji je voleo muziku',
    '#0b6660',
    [
      'Pevač Arion se vraćao kući brodom, sa kovčegom punim nagrada.',
      'Mornari su hteli da mu otmu blago i bace ga u more. „Samo da otpevam još jednu pesmu“, zamolio je.',
      'Pevao je tako lepo da su doplivali delfini. Onda je Arion skočio u talase.',
      'Jedan delfin ga je uzeo na leđa i odneo pravo do obale.',
      'Za nagradu je delfin dobio mesto na nebu. Mali je, ali izgleda baš kao da iskače iz vode.',
    ],
  ],
];

// [pitanje, tačan odgovor, dva pogrešna, objašnjenje, slika: planeta ili sazvežđe]
const D_KVIZ = [
  ['Koja je ovo planeta?', 'Saturn', ['Mars', 'Venera'], 'Saturn prepoznaš po prstenovima.', 'p:saturn'],
  ['Koja je ovo planeta?', 'Mars', ['Neptun', 'Jupiter'], 'Mars je crven od zarđale prašine.', 'p:mars'],
  [
    'Koja je ovo planeta?',
    'Jupiter',
    ['Zemlja', 'Merkur'],
    'Jupiter ima pruge i veliku crvenu pegu.',
    'p:jupiter',
  ],
  ['Koja je ovo planeta?', 'Zemlja', ['Uran', 'Venera'], 'To je naša kuća!', 'p:zemlja'],
  [
    'Koja je ovo planeta?',
    'Neptun',
    ['Mars', 'Saturn'],
    'Neptun je tamnoplav i najdalji od Sunca.',
    'p:neptun',
  ],
  ['Šta je ovo?', 'Mesec', ['Sunce', 'Jupiter'], 'Mesec je siv i pun kratera.', 'p:mesec'],
  ['Koje je ovo sazvežđe?', 'Orion', ['Labud', 'Delfin'], 'Prepoznaš ga po tri zvezde u pojasu.', 's:Ori'],
  ['Koje je ovo sazvežđe?', 'Kasiopeja', ['Orion', 'Pegaz'], 'Kasiopeja liči na slovo W.', 's:Cas'],
  ['Koje je ovo sazvežđe?', 'Veliki medved', ['Lira', 'Delfin'], 'U njemu su Velika kola.', 's:UMa'],
  [
    'Koje je ovo sazvežđe?',
    'Labud',
    ['Kasiopeja', 'Orion'],
    'Labud leti raširenih krila, kao krst.',
    's:Cyg',
  ],
  ['Šta je Sunce?', 'Zvezda', ['Planeta', 'Mesec'], 'Sunce je zvezda koja nam je najbliža.'],
  ['Koja planeta je najveća?', 'Jupiter', ['Zemlja', 'Mars'], 'U Jupiter bi stalo više od hiljadu Zemalja.'],
  ['Koja planeta je najmanja?', 'Merkur', ['Saturn', 'Zemlja'], 'Merkur je samo malo veći od Meseca.'],
  ['Koja planeta je najtoplija?', 'Venera', ['Neptun', 'Mars'], 'Gusti oblaci je greju kao ćebe.'],
  [
    'Od čega su Saturnovi prstenovi?',
    'Od leda i kamenja',
    ['Od oblaka i vetra', 'Od vatre i dima'],
    'Ima ih malih kao pesak i velikih kao kuća.',
  ],
  [
    'Koliko planeta kruži oko Sunca?',
    'Osam',
    ['Pet', 'Dvanaest'],
    'Merkur, Venera, Zemlja, Mars, Jupiter, Saturn, Uran i Neptun.',
  ],
  ['Kako se okreće Uran?', 'Na boku', ['Kao čigra', 'Ne okreće se'], 'Uran se kotrlja kao lopta.'],
  [
    'Koliko dugo putuje svetlost od Sunca do nas?',
    'Oko osam minuta',
    ['Oko osam dana', 'Oko osam godina'],
    'Svetlost je najbrža stvar u svemiru!',
  ],
  ['Koja zvezda pokazuje sever?', 'Severnjača', ['Sirijus', 'Sunce'], 'Ona je na kraju repa Malog medveda.'],
  [
    'Od koga beži Orion?',
    'Od škorpije',
    ['Od labuda', 'Od delfina'],
    'Zato se njih dvoje nikad ne vide zajedno.',
  ],
  [
    'Na čemu je Arion stigao do obale?',
    'Na delfinu',
    ['Na konju', 'Na labudu'],
    'Delfin ga je spasao zbog lepe pesme.',
  ],
  ['Šta je imao Pegaz?', 'Krila', ['Prstenove', 'Dva repa'], 'Pegaz je bio konj koji leti.'],
  [
    'Zašto su na Mesecu još uvek otisci stopala?',
    'Jer nema vetra',
    ['Jer je hladno', 'Jer ih neko čuva'],
    'Na Mesecu nema vazduha, pa ni vetra da ih izbriše.',
  ],
  [
    'Šta vidiš u sredini Orionovog pojasa?',
    'Tri zvezde u nizu',
    ['Jednu veliku planetu', 'Pun mesec'],
    'Tri zvezde jedna do druge čine pojas.',
  ],
];

// Kopno na Zemlji, mreža 256 x 128 (Natural Earth, javno dobro)
const D_KOPNO =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P8PkP8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHD///7///8fAAAAAAAIAAAAHAAAAAAAAAAAAAAAAAAA8P8P/v///wcAAD8BAAAAAAB8AAAAAAAAAAAAAAAAAAMN+PH/////AwAAngEAAAAAAIAAAAAAAAAAAAAAAAAeBHj/wP////8BAAAAAAAAgAEAAG8AAAAAAAAAAAAAAPAf238AwP///wMAAAAAAAAPAID//wEAfgMAAAAAAAAAHwDwAAAA////AQAAAAAAwAEA9P//AAAAAAAAAAAAAID3nxd/AwD+/78AAAAAAABgAC7+////D/gBAAABAAMAAPE/OP4fAPj//wAAAAAaAMCA///////f/48AgADw/w+94v92GP4A9v9/AAAA4H8AABj//////////xs+A/z///9/OOw58AD8/wcAAAD4/4+x/+7///////////8/8P///////x/wD/z/AAAAAPz/H/3/5////////////xj+////////C/gE+A8APwAAf/zx////////////////AMD///////948AP4BwAPAIB//////////////////38A+P//////PzDAAPADAAAA8J///////////////////wD8//////8fAB4A4AMAAADwj///////////////f/QHAOA38P///x8AfgAAAAAAAPAf8P////////////8/DAAAAAfA////PwD+BwAAAAAwMA/+////////////DwAGAACABQD+////APwPAAAAADBAjv////////////8HgA8AADAAAPz///8H/h8AAAAAYECD/////////////wGABwAAAAAA+P///x//fwAAAADOwPv/////////////KYADAAAAAADw////P///AAAAAOb5//////////////8/gAEAAAAAAOD//////38AAAAA4P3//////////////y+AAAAAAAAA4P//////gQEAAAAA/v//////////////LwAAAAAAAACA/v///3/DAwAAAOD///////////////8vAAAAAAAAAAD//////wMBAAAAwP////f//////////ycAAAAAAAAAAP//////HwAAAACA//8f+cP/////////AwAAAAAAAAAA//////8CAAAAAID/+Q/48f////////8hAAAAAAAAAID/////PwAAAAAA/gPzD+Dj////////fzAAAAAAAAAAAP////8fAAAAAAD8Q8aP4+f///////8PAAAAAAAAAAAA/////wcAAAAAAPxAyPj/5///////nwcQAAAAAAAAAAD/////BwAAAAAA/gCI+f/H//////8PBhgAAAAAAAAAAP7///8DAAAAAAB8AIT4/8///////38MDAAAAAAAAAAA/P///wMAAAAAAAD/AAD8////////HwwOAAAAAAAAAAD8////AQAAAAAA+H8AAPz///////8fYAEAAAAAAAAAAOD///8AAAAAAAD8/wAA/v///////z9wAAAAAAAAAAAAoP//PwAAAAAAAP7/xwP+////////fwAAAAAAAAAAAAAA//84AAAAAAAA/v////////////8/AAAAAAAAAAAAAAD/D2AAAAAAAAD///////P//////38AAAAAAAAAAAAAwP4HYAAAAAAAgP/////+5///////PwAAAAAAAAAAAAAA/QdAAAAAAADA//////wf/v////8fAAAAAAAAAAAAAAD5BwABAAAAAOD/////+Z8A/////08AAAAAAAAAAAAAAPADAAAAAAAA8P/////x/wP+////JwAAAAAAAAAAAAAA4AeAAQAAAADw//////P/A/5//v8AAAAAAAAAAAAAAADgBwMGAAAAAPD/////8/8B8D/8TwAAAAAAAAAAAAAAAMCPA3AAAAAA8P/////n/wHwD/hnAAAAAAAAAAAAAAAAAP8BAAAAAADw/////8d/APAH+A9AAAAAAAAAAAAAAAAA7AEAAAAAAPD/////zx8A8APoH0AAAAAAAAAAAAAAAADAHwAAAAAA8P////+fBwDgAcA/AAAAAAAAAAAAAAAAAAAeAAAAAADw/////78BAOABQD8AAAAAAAAAAAAAAAAAAAwAAAAAAPD/////fwAAwAFAPgAAAAAAAAAAAAAAAAAAGPwdAAAAwP////9/DwDAAUAMgAAAAAAAAAAAAAAAAACw/R8AAADA//////8PAMACQACAAgAAAAAAAAAAAAAAAED/PwAAAID//////wcAAAIAAIADAAAAAAAAAAAAAAAAAP5/AAAAAP//////BwAAAoABCAEAAAAAAAAAAAAAAAAA/v8HAAAATPD///8DAAAAsAEMAAAAAAAAAAAAAAAAAAD+/w8AAAAAgP///wMAAABgAw4AAAAAAAAAAAAAAAAAAP//DwAAAACA////AAAAAMCCDwAAAAAAAAAAAAAAAACA//8PAAAAAID//38AAAAAwMHvAQAAAAAAAAAAAAAAAID//x8AAAAAwP//PwAAAACAw49AAAAAAAAAAAAAAAAAwP///wAAAACA//8fAAAAAADDZ8AGAAAAAAAAAAAAAACA////DwAAAAD//w8AAAAAAAZmwD8AAAAAAAAAAAAAAMD///8/AAAAAP//DwAAAAAABKAA/gAAAAAAAAAAAAAAwP///38AAAAA/v8PAAAAAAAYAID8QQAAAAAAAAAAAACA////fwAAAAD+/w8AAAAAAMABAPwBAAAAAAAAAAAAAAD///9/AAAAAP7/DwAAAAAAAAABIAMEAAAAAAAAAAAAAP7//z8AAAAA/P8fAAAAAAAAAAAAAAAAAAAAAAAAAAAA/v//HwAAAAD8/x8AAAAAAAAAQCAAAAAAAAAAAAAAAAD8//8PAAAAAP7/HwgAAAAAAADgIQAAAAAAAAAAAAAAAPz//w8AAAAA/v8fDAAAAAAAAPZgAEAAAAAAAAAAAAAA8P//DwAAAAD//w8HAAAAAAAA/3MAAAAAAAAAAAAAAADg//8PAAAAAP//hwcAAAAAAID/9wAAQAAAAAAAAAAAAMD//w8AAAAA/v+BBwAAAAAAwP//AAAAAAAAAAAAAAAAwP//BwAAAAD+/4EHAAAAAADw//8DAAAAAAAAAAAAAADA//8HAAAAAPz/gQMAAAAAAPz//wNAAAAAAAAAAAAAAMD//wEAAAAA/P+BAwAAAAAA/v//BwAAAAAAAAAAAAAAwP8/AAAAAAD8/4EDAAAAAAD+//8PAAAAAAAAAAAAAADA/x8AAAAAAPh/AAAAAAAAAP7//x8AAAAAAAAAAAAAAMD/HwAAAAAA+H8AAAAAAAAA/v//HwAAAAAAAAAAAAAA4P8fAAAAAADwfwAAAAAAAAD8//8fAAAAAAAAAAAAAADg/w8AAAAAAPA/AAAAAAAAAPz//x8AAAAAAAAAAAAAAOD/BwAAAAAA4B8AAAAAAAAA/M//HwAAAAAAAAAAAAAA4P8HAAAAAADgDwAAAAAAAAD8AP8PAAAAAAAAAAAAAADgvwMAAAAAAEAAAAAAAAAAABwA/QcAAAAAAAAAAAAAAPB/AAAAAAAAAAAAAAAAAAAAAAD4BwAIAAAAAAAAAAAA8H8AAAAAAAAAAAAAAAAAAAAAAPAHABAAAAAAAAAAAADwPwAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAPAPAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAA+AMAAAAAAAAAAAAAAAAAAAAAAIABAAwAAAAAAAAAAAD4AwAAAAAAAAAAAAAAAAAAAAAAAAEABgAAAAAAAAAAAPgDAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAA+AAAAAAAAAAAAAAAAAAAAAAAAAAAwAEAAAAAAAAAAAD4AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPwBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAADwAQBAAMeH/wEAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAP//Af7//////wEAAAAAAAAAAAAAAOAHAAAAAAAAAID3//+B/////////wEAAAAAAAAAAAAAYA8AAAAACPz///////H//////////wAAAAAAAAAADwAgHwAAAID/////////////////////AQAAAACABoD///sfAAAA8P///////////////////38AAAAA+P///////wMAAAD4////////////////////HwAAAID///////83AAAA8P////////////////////8PAAAA/////////wcA4ID//////////////////////x8AAGDA////////AQDwgfj/////////////////////BwAAAID///////8/HBwA//////////////////////8DAAAA+P////////8f/P///////////////////////w8AAAD4/////////////////////////////////////wD/HwD8/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////w==';

// Koliko je svemir velik? [oznaka, ime, širina u metrima, pomeraj u odnosu na sledeći, boja neba, veličina rečima, tekst]
// Snimci glasa: 'velicina-1', 'velicina-2' ... (redni broj koraka)
const D_VELICINA = [
  ['dete', 'Ti', 1.2, 'oko 1 metar', 'Ovo si ti! Odavde krećemo na najduže putovanje na svetu.'],
  [
    'kit',
    'Plavi kit',
    30,
    'oko 30 metara',
    'Najveća životinja koja je ikada živela. Da bi bila duga kao kit, 25 dece mora da legne u red.',
  ],
  [
    'toranj',
    'Avalski toranj',
    204,
    'oko 200 metara',
    'Sedam plavih kitova, jedan na drugom, i eto te na vrhu tornja.',
  ],
  [
    'planina',
    'Mont Everest',
    8849,
    'skoro 9 kilometara',
    'Najviša planina na svetu. Avalski toranj bi stao u nju više od četrdeset puta.',
  ],
  [
    'mesec',
    'Mesec',
    precnikTela('mesec') * 1e3,
    'oko 3.500 kilometara',
    'Pravo u svemir! Oko celog Meseca bi autom vozio nekoliko dana, bez spavanja.',
  ],
  [
    'zemlja',
    'Zemlja',
    precnikTela('zemlja') * 1e3,
    'oko 12.700 kilometara',
    'Naša kuća. Tu su svi ljudi, sve životinje i sva mora.',
  ],
  [
    'jupiter',
    'Jupiter',
    precnikTela('jupiter') * 1e3,
    'oko 140.000 kilometara',
    'Najveća planeta. Jedanaest Zemalja bi stalo u red preko njega.',
  ],
  [
    'sunce',
    'Sunce',
    precnikTela('sunce') * 1e3,
    'oko 1,4 miliona kilometara',
    'Preko Sunca bi stalo 109 Zemalja u jednom redu.',
  ],
  [
    'staza',
    'Zemljin put oko Sunca',
    2.992e11,
    'oko 300 miliona kilometara',
    'Kad bi autom krenuo do Sunca, vozio bi oko 170 godina. A Zemlja ceo ovaj krug obiđe za godinu dana.',
  ],
  [
    'sistem',
    'Sunčev sistem',
    9.0e12,
    'oko 9 milijardi kilometara',
    'Osam planeta i jedno Sunce. Svetlost, najbrža stvar u svemiru, ovo prelazi za oko osam sati.',
  ],
  [
    'komsija',
    'Najbliža druga zvezda',
    8.03e16,
    'oko 4 svetlosne godine od nas',
    'Zove se Proksima. Svetlost do nje putuje četiri godine, a naše letelice bi putovale desetinama hiljada godina.',
  ],
  [
    'zvezde',
    'Zvezde sa našeg neba',
    1.9e19,
    'oko 2.000 svetlosnih godina',
    'Skoro sve zvezde koje vidiš golim okom su ovde. Svetlost sa Rigela krenula je ka nama još u doba vitezova.',
  ],
  [
    'galaksija',
    'Mlečni put',
    9.5e20,
    'oko 100.000 svetlosnih godina',
    'Naša galaksija. U njoj je više od sto milijardi zvezda, a Sunce je samo jedna od njih.',
  ],
  [
    'grupa',
    'Galaksije u komšiluku',
    9.5e22,
    'oko 10 miliona svetlosnih godina',
    'Ovde je i Andromedina galaksija. Nju možeš da vidiš golim okom, kad je nebo baš mračno.',
  ],
  [
    'lanijakea',
    'Lanijakea',
    4.9e24,
    'oko 500 miliona svetlosnih godina',
    'Naš ogromni grad od sto hiljada galaksija. Ime je havajsko i znači beskrajno nebo.',
  ],
  [
    'svemir',
    'Ceo svemir koji vidimo',
    8.8e26,
    'oko 93 milijarde svetlosnih godina',
    'Svaka tačkica je gomila galaksija. A negde unutra, na jednoj maloj plavoj planeti, sediš ti.',
  ],
];
