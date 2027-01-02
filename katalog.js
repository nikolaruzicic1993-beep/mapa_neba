// Podaci za kartice: vrsta, međunarodni naziv, prečnik, zanimljivost za decu i autor slike. Ovde se menjaju tekstovi.
// „trag“ je kako da se prepozna na nebu, za preporuke u „Večeras“.
// Ključ je oznaka objekta na mapi. Što nije poznato, izostavlja se, i taj red se na kartici ne pojavi.
// Prečnici zvezda i jata su zaokruženi, prema Vikipediji (januar 2027).
const precnikKm = k => precnikTela(k).toLocaleString('sr-Latn-RS', { maximumFractionDigits: 0 }) + ' km';
const KATALOG = {
  'Sun': { precnik: `${precnikKm('sunce')}, kao 109 Zemalja u nizu` },
  'Moon': { precnik: `${precnikKm('mesec')}, oko četvrtine Zemljinog` },
  'Mercury': {
    trag: 'Mirna tačka nisko u sumraku, kratko se vidi',
    precnik: `${precnikKm('merkur')}, malo veći od Mesečevog`,
  },
  'Venus': { trag: 'Najsjajnija tačka na nebu, bela i mirna', precnik: `${precnikKm('venera')}, skoro kao Zemljin` },
  'Mars': { trag: 'Crvenkasta tačka koja ne treperi', precnik: `${precnikKm('mars')}, oko pola Zemljinog` },
  'Jupiter': {
    trag: 'Veoma sjajna bela tačka koja ne treperi',
    precnik: `${precnikKm('jupiter')}, kao 11 Zemalja u nizu`,
  },
  'Saturn': { trag: 'Mirna žućkasta tačka', precnik: `${precnikKm('saturn')} bez prstenova, kao 9 Zemalja u nizu` },
  'Uranus': { trag: 'Kroz dvogled sitna tačka, malo zelenkasta', precnik: `${precnikKm('uran')}, kao 4 Zemlje u nizu` },
  'Neptune': { trag: 'Kroz dvogled jedva vidljiva tačka', precnik: `${precnikKm('neptun')}, skoro kao 4 Zemlje u nizu` },
  'mss': {
    naziv: 'International Space Station, ISS',
    precnik: '109 m, duža je od fudbalskog terena',
    deca: 'Astronauti na njoj svakog dana vide 16 izlazaka Sunca.',
    slika: 'g-stanica.webp',
    autor: 'NASA, Tomas Peske',
  },

  'z.Sirius': {
    tip: 'Bela zvezda',
    precnik: '1,7 puta šira od Sunca',
    deca: 'Zovu ga i „pseća zvezda“, jer je u Velikom psu. Otuda i izraz „pasje vrućine“.',
  },
  'z.Canopus': {
    tip: 'Beli džin',
    precnik: 'oko 70 puta šira od Sunca',
    deca: 'Svemirske letelice gledaju baš u ovu zvezdu da bi znale kako su okrenute.',
  },
  'z.Arcturus': {
    tip: 'Narandžasti džin',
    precnik: 'oko 25 puta šira od Sunca',
    deca: 'Svetlost koju sada vidiš krenula je odande pre oko 37 godina. Pitaj odrasle šta su tada radili!',
  },
  'z.Vega': {
    tip: 'Bela zvezda',
    precnik: 'oko 2,5 puta šira od Sunca',
    deca: 'Posle Sunca, ovo je prva zvezda koju su ljudi fotografisali, još 1850. godine.',
  },
  'z.Capella': {
    tip: 'Žuti džin',
    precnik: 'oko 12 puta šira od Sunca',
    deca: 'Ime joj znači „kozica“. Kočijaš je nosi na ramenu.',
  },
  'z.Rigel': {
    tip: 'Plavi superdžin',
    precnik: 'oko 75 puta šira od Sunca',
    deca: 'Plave zvezde su najvrelije, a crvene najhladnije. Uporedi Rigel i Betelgez!',
  },
  'z.Procyon': {
    tip: 'Žutobela zvezda',
    precnik: '2 puta šira od Sunca',
    deca: 'Sa Sirijusom i Betelgezom pravi veliki Zimski trougao. Vidiš li ga?',
  },
  'z.Betelgeuse': {
    tip: 'Crveni superdžin',
    precnik: 'oko 760 puta šira od Sunca',
    deca: 'Krajem 2019. je toliko potamnela da se to videlo i golim okom. Posle je opet zasijala.',
  },
  'z.Altair': {
    tip: 'Bela zvezda',
    precnik: 'oko 2 puta šira od Sunca',
    deca: 'Sa Vegom i Denebom pravi veliki Letnji trougao. Probaj da ga nađeš!',
  },
  'z.Aldebaran': {
    tip: 'Narandžasti džin',
    precnik: 'oko 45 puta šira od Sunca',
    deca: 'Ime znači „onaj koji prati“, jer preko neba ide za Vlašićima.',
  },
  'z.Spica': {
    tip: 'Plavobela zvezda',
    precnik: 'oko 7 puta šira od Sunca',
    deca: 'Prati luk drške Velikih kola: prvo stižeš do Arktura, a onda do Spike.',
  },
  'z.Antares': {
    tip: 'Crveni superdžin',
    precnik: 'oko 680 puta šira od Sunca',
    deca: 'Da je na mestu Sunca, Zemlja i Mars bi bili u njoj!',
  },
  'z.Pollux': {
    tip: 'Narandžasti džin',
    precnik: '9 puta šira od Sunca',
    deca: 'Kastor i Poluks su blizanci, ali nisu iste boje. Poluks je malo žući.',
  },
  'z.Castor': {
    tip: 'Šest zvezda koje izgledaju kao jedna',
    deca: 'Zamisli zalazak šest sunaca odjednom. Tamo bi to bilo moguće!',
  },
  'z.Fomalhaut': {
    tip: 'Bela zvezda',
    precnik: '1,8 puta šira od Sunca',
    deca: 'Ime znači „riblja usta“, jer je u Južnoj ribi.',
  },
  'z.Deneb': {
    tip: 'Beli superdžin',
    precnik: 'oko 200 puta šira od Sunca',
    deca: 'Ime znači „rep“. Na nebu je to baš Labudov rep.',
  },
  'z.Regulus': {
    tip: 'Plavobela zvezda',
    precnik: 'oko 4 puta šira od Sunca',
    deca: 'Okrene se oko sebe za samo 16 sati. Suncu za to treba skoro mesec dana.',
  },
  'z.Polaris': {
    tip: 'Žuti superdžin',
    precnik: 'oko 46 puta šira od Sunca',
    deca: 'Kad je nađeš, znaš gde je sever, i bez kompasa. Tako su mornari nalazili put.',
  },
  'z.Bellatrix': { tip: 'Plavi džin', precnik: 'oko 6 puta šira od Sunca' },
  'z.Alnilam': { tip: 'Plavi superdžin', precnik: 'oko 33 puta šira od Sunca' },
  'z.Mizar': {
    tip: 'Više zvezda zajedno',
    deca: 'Pogledaj pažljivo: tik uz Mizar stoji slabija zvezda, Alkor. Vidiš li je?',
  },
  'z.Dubhe': {
    tip: 'Narandžasti džin',
    precnik: 'oko 27 puta šira od Sunca',
    deca: 'Produži liniju od Meraka kroz Dube još pet puta i stižeš do Severnjače.',
  },
  'z.Rigil Kentaurus': {
    tip: 'Žuta zvezda, skoro kao Sunce',
    deca: 'Najbliža je, a ipak bi i najbržem avionu trebalo preko milion godina da stigne.',
  },

  's.Ori': {
    trag: 'Tri zvezde u nizu su pojas lovca',
    deca: 'Prvo nađi pojas: tri zvezde skoro u savršenoj liniji. Posle je sve lako!',
  },
  's.UMa': {
    trag: 'Sedam zvezda u obliku kola',
    deca: 'Velika kola nisu ceo medved, već samo njegova leđa i rep.',
  },
  's.UMi': {
    trag: 'Na kraju repa je Severnjača, koja pokazuje sever',
    deca: 'Severnjača je na samom vrhu repa Malog medveda.',
  },
  's.Cas': {
    trag: 'Pet zvezda u obliku slova W',
    deca: 'Kad je nisko, liči na slovo W. Kad se popne visoko, liči na slovo M.',
  },
  's.Cyg': {
    trag: 'Veliki krst, kao ptica u letu',
    deca: 'Zovu ga i Severni krst. Vidiš li krst ili pticu?',
  },
  's.Lyr': {
    trag: 'Sjajna Vega i mali romb ispod nje',
    deca: 'Lira je stari instrument sa žicama, kao mala harfa.',
  },
  's.Gem': {
    trag: 'Dve sjajne zvezde jedna do druge, Kastor i Poluks',
    deca: 'Spoji zvezde i videćeš dva čovečuljka koji se drže za ruke.',
  },
  's.Peg': {
    trag: 'Veliki kvadrat od četiri zvezde',
    deca: 'U jednu stranicu Pegazovog kvadrata stalo bi oko 30 punih Meseca u nizu.',
  },
  's.And': {
    trag: 'Luk od tri zvezde, polazi od Pegazovog kvadrata',
    deca: 'Ovde je galaksija M31, najdalja stvar koju većina ljudi može da vidi golim okom.',
  },
  's.Per': {
    trag: 'Slovo Y između Kasiopeje i Vlašića',
    deca: 'Svakog avgusta odavde doleću Perseidi, najpoznatije zvezde padalice.',
  },
  's.Leo': {
    trag: 'Obrnuti znak pitanja je lavlja griva',
    deca: 'Svakog novembra iz Lava doleću meteori Leonidi.',
  },
  's.Tau': {
    trag: 'Slovo V sa narandžastim Aldebaranom',
    deca: 'Na bikovim leđima su Vlašići, a glava mu je slovo V. Nađi oboje!',
  },
  's.Sco': {
    trag: 'Crveni Antares i dug savijen rep',
    deca: 'Jedno od retkih sazvežđa koje stvarno liči na ono što mu ime kaže.',
  },
  's.Vir': {
    trag: 'Sjajna bela Spika, ostalo je bleđe',
    deca: 'U ovom pravcu je jato od preko hiljadu galaksija, ali za njih treba teleskop.',
  },
  's.Sgr': {
    trag: 'Liči na čajnik, nisko na jugu',
    deca: 'U tom pravcu, u srcu naše galaksije, krije se ogromna crna rupa.',
  },
  's.Del': {
    trag: 'Mali romb sa repom',
    deca: 'Jedno je od najmanjih sazvežđa, a baš liči na delfina koji skače.',
  },
  's.CMa': {
    trag: 'Blistavi Sirijus i nekoliko zvezda ispod njega',
    deca: 'Veliki pas na nebu ide za svojim gospodarom, lovcem Orionom.',
  },
  's.Her': {
    trag: 'Iskrivljen kvadrat između Vege i Arktura',
    deca: 'Kod nas Herkul na nebu visi naglavačke.',
  },
  's.Dra': {
    trag: 'Dug niz zvezda oko Malog medveda',
    deca: 'Kad su građene piramide, Severnjača je bila jedna zvezda iz Zmaja.',
  },
  's.Aur': { trag: 'Petougao sa sjajnom Kapelom', deca: 'Kočijaš na ramenu nosi kozu. To je sjajna Kapela.' },
  's.Boo': { trag: 'Kao papirni zmaj, a na dnu je narandžasti Arktur' },
  's.Aql': { trag: 'Sjajni Altair sa po jednom zvezdom sa svake strane' },
  's.CrB': { trag: 'Mali polukrug od sedam zvezda' },
  's.Cep': { trag: 'Kao kućica sa krovom, blizu Kasiopeje' },
  's.Ari': { trag: 'Tri zvezde u blagom luku, između Bika i Pegaza' },
  's.Hya': { deca: 'Toliko je duga da joj treba više od šest sati da cela izađe.' },

  'M31': {
    tip: 'Spiralna galaksija',
    naziv: 'Andromeda Galaxy',
    precnik: 'oko 152.000 svetlosnih godina',
    deca: 'U njoj ima više zvezda nego u našoj galaksiji. Možda će se jednog dana njih dve spojiti.',
    slika: 'g-m31.webp',
    autor: 'T. A. Rector, B. A. Wolpa/NOIRLab/NSF/AURA',
  },
  'M45': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Pleiades',
    precnik: 'oko 40 svetlosnih godina',
    deca: 'Izbroj koliko ih vidiš bez dvogleda. Šest je odlično, a sedam je za pohvalu!',
    slika: 'g-m45.webp',
    autor:
      'NOIRLab/NSF/AURA/T. A. Rector (University of Alaska Anchorage), R. Cool (University of Arizona), WIYN',
  },
  'M42': {
    tip: 'Maglina',
    naziv: 'Orion Nebula',
    precnik: 'oko 25 svetlosnih godina',
    deca: 'Ovo je porodilište za zvezde. Baš sada se tamo rađaju nove!',
    slika: 'g-m42.webp',
    autor: 'NASA, ESA, M. Robberto (STScI/ESA), Hubble Orion Treasury Project Team',
  },
  'M44': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Beehive Cluster, Praesepe',
    precnik: 'oko 23 svetlosne godine',
    deca: 'Ljudi su mislili da je oblačić, dok Galilej kroz teleskop nije izbrojao četrdesetak zvezda.',
    slika: 'g-m44.webp',
    autor: 'NOIRLab/NSF/AURA',
  },
  'M13': {
    tip: 'Zbijeno zvezdano jato',
    naziv: 'Hercules Globular Cluster',
    precnik: 'oko 170 svetlosnih godina',
    deca: 'Ljudi su 1974. ka njemu poslali radio-poruku. Stići će tek za oko 24.000 godina.',
    slika: 'g-m13.webp',
    autor: 'T. A. Rector (University of Alaska Anchorage), H. Schweiker (WIYN, NOIRLab/NSF/AURA)',
  },
  'HChi': {
    tip: 'Dva otvorena zvezdana jata',
    naziv: 'Double Cluster, NGC 869 i NGC 884',
    deca: 'Kroz dvogled vidiš oba odjednom, kao dve šake prosutog šećera.',
    slika: 'g-hchi.webp',
    autor: 'N. A. Sharp/NOIRLab/NSF/AURA',
  },
  'M8': {
    tip: 'Maglina',
    naziv: 'Lagoon Nebula',
    precnik: 'oko 110 svetlosnih godina',
    deca: 'Ružičasta boja dolazi od vodonika, istog gasa od kog je i Sunce.',
    slika: 'g-m8.webp',
    autor: 'SSRO/PROMPT/CTIO/NOIRLab/NSF/AURA',
  },
  'M3': {
    tip: 'Zbijeno zvezdano jato',
    naziv: 'Messier 3',
    deca: 'Zvezde u njemu su više nego dvostruko starije od naše Zemlje.',
    slika: 'g-m3.webp',
    autor: 'S. Kafka, K. Honeycutt, Indiana University/WIYN/NOIRLab/NSF',
  },
  'M5': {
    tip: 'Zbijeno zvezdano jato',
    naziv: 'Messier 5',
    precnik: 'oko 160 svetlosnih godina',
    deca: 'Da živiš usred ovog jata, noć bi bila puna zvezda sjajnijih od Venere.',
    slika: 'g-m5.webp',
    autor: 'Hillary Mathis, REU Program/NOIRLab/NSF/AURA',
  },
  'M11': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Wild Duck Cluster',
    deca: 'Ime je dobilo jer nekima liči na jato pataka u letu.',
    slika: 'g-m11.webp',
    autor: 'N. A. Sharp, REU program/NOIRLab/NSF/AURA',
  },
  'M15': {
    tip: 'Zbijeno zvezdano jato',
    naziv: 'Messier 15',
    precnik: 'oko 175 svetlosnih godina',
    deca: 'Jedno je od najgušćih jata koja znamo. U sredini su zvezde baš u gužvi.',
    slika: 'g-m15.webp',
    autor: 'T. A. Rector (University of Alaska Anchorage), H. Schweiker (WIYN, NOIRLab/NSF/AURA)',
  },
  'M22': {
    tip: 'Zbijeno zvezdano jato',
    naziv: 'Messier 22',
    precnik: 'oko 100 svetlosnih godina',
    deca: 'To je jedno od nama najbližih zbijenih jata.',
    slika: 'g-m22.webp',
    autor: 'N. A. Sharp, REU program/NOIRLab/NSF/AURA',
  },
  'M27': {
    tip: 'Planetarna maglina',
    naziv: 'Dumbbell Nebula',
    precnik: 'oko 3 svetlosne godine',
    deca: 'Nešto slično će za oko pet milijardi godina ostati i od našeg Sunca.',
    slika: 'g-m27.webp',
    autor: 'REU program/NOIRLab/NSF/AURA',
  },
  'M33': {
    tip: 'Spiralna galaksija',
    naziv: 'Triangulum Galaxy',
    precnik: 'oko 61.000 svetlosnih godina',
    deca: 'Ona je treća po veličini u našem komšiluku, posle Andromede i Mlečnog puta.',
    slika: 'g-m33.webp',
    autor: 'T. A. Rector (NRAO/AUI/NSF, NOIRLab/NSF/AURA), M. Hanna (NOIRLab/NSF/AURA)',
  },
  'M35': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Messier 35',
    precnik: 'oko 22 svetlosne godine',
    deca: 'Na slici su dva jata! Ono malo, dole desno, mnogo je dalje od nas.',
    slika: 'g-m35.webp',
    autor: 'N. A. Sharp/NOIRLab/NSF/AURA',
  },
  'M37': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Messier 37',
    precnik: 'oko 25 svetlosnih godina',
    deca: 'U njemu je preko 500 zvezda koje su rođene zajedno.',
    slika: 'g-m37.webp',
    autor: 'NOIRLab/NSF/AURA',
  },
  'M41': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Messier 41',
    precnik: 'oko 25 svetlosnih godina',
    deca: 'Nađi Sirijus, pa spusti dvogled malo niže. Tu je!',
    slika: 'g-m41.webp',
    autor: 'NOIRLab/NSF/AURA',
  },
  'M81': {
    tip: 'Spiralna galaksija',
    naziv: 'Bode’s Galaxy',
    precnik: 'oko 96.000 svetlosnih godina',
    deca: 'Svetlost koju vidiš krenula je odande kad na Zemlji još nije bilo ljudi.',
    slika: 'g-m81.webp',
    autor: 'N. A. Sharp/NOIRLab/NSF/AURA',
  },
  'Mel25': {
    tip: 'Otvoreno zvezdano jato',
    naziv: 'Hyades',
    precnik: 'oko 20 svetlosnih godina u jezgru',
    deca: 'Ovo je nama najbliže zvezdano jato.',
  },
  'Cr399': {
    tip: 'Skupina zvezda',
    naziv: 'Coathanger, Brocchi’s Cluster',
    deca: 'Okrenuta je naopako. Kroz dvogled ćeš je odmah prepoznati!',
  },
};
