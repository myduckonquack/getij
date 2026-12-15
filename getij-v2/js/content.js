// Getij · teksten
window.CONTENT = {
  phases: {
    menstruatie: {
      name: 'Menstruatie', season: 'Binnenwinter', color: 'var(--c-mens)', icon: '❄︎',
      short: 'Rust en warmte',
      body: 'Je hormonen zijn op hun laagst. Het baarmoederslijmvlies laat los, en dat kan gepaard gaan met krampen, vermoeidheid en een lager energiepeil.',
      self: [
        'Rust is geen luxe nu. Plan minder als dat kan.',
        'Warmte op je buik of onderrug helpt veel vrouwen bij krampen.',
        'IJzerrijk eten (peulvruchten, groene groenten, vlees) vult aan wat je verliest.',
        'Rustig bewegen, zoals wandelen of stretchen, kan krampen verlichten.',
      ],
      partner: [
        'Vraag wat ze nodig heeft in plaats van te raden. Kijk ook naar haar handleiding hieronder.',
        'Neem iets uit handen: koken, boodschappen, de afwas.',
        'Zorg voor warmte: een kruik, thee, een dekentje op de bank.',
        'Minder energie is geen desinteresse. Neem het niet persoonlijk.',
      ],
    },
    folliculair: {
      name: 'Folliculaire fase', season: 'Binnenlente', color: 'var(--c-foll)', icon: '❀',
      short: 'Energie komt terug',
      body: 'Oestrogeen stijgt weer. Veel vrouwen merken dat hun energie, zin in nieuwe dingen en helderheid in het hoofd terugkomen.',
      self: [
        'Een goed moment om nieuwe plannen te maken of iets uit te proberen.',
        'Je lichaam kan nu vaak meer hebben: zin in een stevigere workout? Ga ervoor.',
        'Gebruik de frisse energie, maar plan niet zo vol dat het straks tegenvalt.',
      ],
      partner: [
        'Goede week om samen iets nieuws te doen of een uitje te plannen.',
        'Ze heeft vaak meer ruimte voor plannen en gesprekken over de toekomst.',
        'Vier mee wat er goed gaat.',
      ],
    },
    eisprong: {
      name: 'Rond de eisprong', season: 'Binnenzomer', color: 'var(--c-ovu)', icon: '☀︎',
      short: 'Sociaal en energiek',
      body: 'Oestrogeen piekt en er komt een eicel vrij. Veel vrouwen voelen zich nu energiek, sociaal en zelfverzekerd. Sommigen hebben wat lichte pijn aan één kant van de onderbuik.',
      self: [
        'Mooi moment voor sociale afspraken, presentaties of lastige gesprekken.',
        'Drink genoeg; je lichaamstemperatuur stijgt licht na de eisprong.',
        'Een steekje in je onderbuik rond deze dagen is meestal onschuldig.',
      ],
      partner: [
        'Ze is vaak sociaal en energiek: plan iets leuks met vrienden of samen.',
        'Goed moment voor gesprekken die je hebt laten liggen.',
        'Geniet van de energie, zonder te verwachten dat het altijd zo is.',
      ],
    },
    luteaal: {
      name: 'Luteale fase', season: 'Binnenherfst', color: 'var(--c-lut)', icon: '❦',
      short: 'Naar binnen keren',
      body: 'Progesteron neemt het over. In de dagen voor de menstruatie dalen de hormonen weer. Dat kan zorgen voor PMS: gevoeligheid, prikkelbaarheid, trek, een opgeblazen gevoel of slechter slapen.',
      self: [
        'Wees mild voor jezelf als je je gevoeliger voelt. Dat komt door je hormonen, het is geen aanstellerij.',
        'Regelmatig eten en minder cafeïne en alcohol helpen bij schommelingen.',
        'Zeg vaker nee tegen dingen die energie kosten.',
        'Zin in zoet? Een stukje pure chocolade mag.',
      ],
      partner: [
        'Extra geduld helpt. Een kort lontje gaat meestal niet over jou.',
        'Verrassingen met eten en kleine attenties doen het nu vaak goed.',
        'Wees de rustige factor: minder plannen, meer samen op de bank.',
        'Vraag of ze wil praten, of juist even ruimte wil.',
      ],
    },
  },

  // Voorstellen voor "Mijn handleiding" per fase (zij past ze zelf aan)
  manualSuggestions: {
    menstruatie: { helps: ['Een kruik', 'Thee zonder dat ik erom vraag', 'Rustig thuis', 'Jij kookt'], avoid: ['Grote plannen', 'Vragen of ik "weer" ongesteld ben'] },
    folliculair: { helps: ['Samen iets nieuws doen', 'Plannen maken'], avoid: [] },
    eisprong: { helps: ['Afspreken met vrienden', 'Samen sporten'], avoid: [] },
    luteaal: { helps: ['Geduld', 'Lekker eten', 'Even alleen zijn als ik dat zeg'], avoid: ['Discussies op de late avond', 'Opmerkingen over mijn humeur'] },
  },

  flow: [
    { id: 'geen', label: 'Geen' },
    { id: 'spotting', label: 'Spotting' },
    { id: 'licht', label: 'Licht' },
    { id: 'gemiddeld', label: 'Gemiddeld' },
    { id: 'hevig', label: 'Hevig' },
  ],
  symptoms: [
    'Krampen', 'Hoofdpijn', 'Migraine', 'Rugpijn', 'Gevoelige borsten', 'Opgeblazen',
    'Misselijk', 'Moe', 'Puistjes', 'Trek', 'Slecht geslapen', 'Darmklachten', 'Duizelig', 'Pijnlijke benen',
  ],
  moods: ['Rustig', 'Blij', 'Energiek', 'Zelfverzekerd', 'Gevoelig', 'Prikkelbaar', 'Somber', 'Angstig', 'Emotioneel', 'Onrustig'],
  energy: ['Leeg', 'Laag', 'Oké', 'Goed', 'Vol'],
  energyFaces: ['😩', '😕', '😐', '🙂', '😄'],
  sleep: ['Slecht', 'Matig', 'Oké', 'Goed', 'Heerlijk'],
  discharge: ['Droog', 'Plakkerig', 'Romig', 'Waterig', 'Eiwitachtig'],
  needs: [
    '🫖 Thee', '🔥 Een kruik', '🍫 Chocolade', '🤗 Een knuffel', '🛋️ Samen op de bank',
    '🌿 Ruimte voor mezelf', '😴 Rust', '🍝 Lekker eten halen', '🧺 Hulp in huis',
    '🚶‍♀️ Samen wandelen', '💬 Even praten', '📅 Geen grote plannen', '💆‍♀️ Massage', '🎬 Filmavond',
  ],
  listSuggestions: ['Tampons', 'Maandverband', 'Inlegkruisjes', 'Pijnstillers', 'Pure chocolade', 'Thee', 'Warmtepleisters', 'Ijzerrijke snacks'],
  partnerReplies: ['❤️ Gezien!', '🍫 Ik neem iets lekkers mee', '🍝 Ik regel het eten', '🫖 Thee komt eraan', '🤗 Knuffel van mij', '🛋️ Vanavond rustig aan'],
  herReplies: ['❤️ Dankjewel', '🥰 Je bent lief', '🙏 Fijn dat je het vraagt'],

  // Uitleg voor de partner
  learn: [
    { t: 'Wat is een cyclus?', b: 'Een cyclus loopt van de eerste dag van de menstruatie tot de dag vóór de volgende. Gemiddeld is dat ongeveer 29 dagen, maar 25 tot 30 dagen is heel normaal, en het kan per maand een paar dagen schuiven.' },
    { t: 'Waarom wisselt haar energie?', b: 'Hormonen als oestrogeen en progesteron stijgen en dalen in een vast patroon. Dat beïnvloedt energie, slaap, eetlust en stemming. Haar humeur ligt dus niet alleen aan haar dag, en ook niet aan jou.' },
    { t: 'Wat is PMS?', b: 'In de dagen vóór de menstruatie hebben veel vrouwen lichamelijke of emotionele klachten: gevoelige borsten, een opgeblazen gevoel, prikkelbaarheid of somberheid. Bij een klein deel is het zo heftig dat het dagelijks leven eronder lijdt. Serieus nemen helpt meer dan "het zijn je hormonen" zeggen.' },
    { t: 'Hoe help je bij krampen?', b: 'Warmte (een kruik of warmtepleister), rust, iets te drinken en zorgen dat ze niets hoeft. Vraag of ze een pijnstiller wil. Is de pijn zo erg dat ze er niet van kan werken of slapen, dan is dat iets voor de huisarts.' },
    { t: 'Wat zeg je beter niet?', b: '"Ben je ongesteld ofzo?" als reactie op een emotie. Het maakt haar gevoel kleiner. Vraag liever hoe het gaat of wat ze nodig heeft.' },
    { t: 'Hoe betrouwbaar is de voorspelling?', b: 'Getij rekent met haar eigen cycli. Maar slechts een klein deel van de vrouwen heeft precies 28 dagen en de eisprong valt lang niet altijd op dag 14. Zie de datum als een schatting met een paar dagen marge.' },
  ],

  signals: {
    kort: { t: 'Korte cycli', b: 'Je laatste cycli waren korter dan 21 dagen. Dat kan onschuldig zijn, maar het is goed om dit eens met je huisarts te bespreken.', url: 'https://www.thuisarts.nl/vaginaal-bloedverlies' },
    lang: { t: 'Lange cycli', b: 'Je laatste cycli waren langer dan 35 dagen. Dat komt vaker voor (bijv. bij stress of na stoppen met de pil), maar bespreek het met je huisarts als het zo blijft.', url: 'https://www.thuisarts.nl/vaginaal-bloedverlies' },
    langeMenstruatie: { t: 'Lange menstruatie', b: 'Een van je laatste menstruaties duurde langer dan 8 dagen. Gebeurt dat vaker, overleg dan met je huisarts.', url: 'https://www.thuisarts.nl/ongesteld-en-veel-bloed-verliezen' },
    uitgebleven: { t: 'Al lang geen menstruatie', b: 'Je laatste menstruatie is meer dan 3 maanden geleden. Klopt dat? Dan is het verstandig om contact op te nemen met je huisarts.', url: 'https://www.thuisarts.nl/vaginaal-bloedverlies' },
    hevig: { t: 'Veel bloedverlies', b: 'Je noteerde vaak "hevig". Heel veel bloedverlies kan vermoeiend zijn en tot bloedarmoede leiden. Je huisarts kan helpen.', url: 'https://www.thuisarts.nl/ongesteld-en-veel-bloed-verliezen' },
    pijn: { t: 'Veel pijn', b: 'Je gaf meerdere keren een pijnscore van 7 of hoger tijdens je menstruatie. Pijn die je dagelijks leven beperkt, hoef je niet "gewoon te accepteren". Bespreek het met je huisarts.', url: 'https://www.thuisarts.nl/vaginaal-bloedverlies/ik-heb-menstruatiepijn' },
    onregelmatig: { t: 'Wisselende cycluslengte', b: 'Je cycli verschillen meer dan een week van elkaar. Daardoor is de voorspelling minder zeker. Wisselingen zijn vaak normaal; maak je je zorgen, vraag het je huisarts.', url: 'https://www.thuisarts.nl/vaginaal-bloedverlies' },
  },

  confidence: {
    laag: 'Nog weinig gegevens: de voorspelling is een ruwe schatting.',
    gemiddeld: 'Redelijk zeker: je cyclus schommelt een beetje.',
    hoog: 'Vrij zeker: je cyclus is regelmatig.',
  },

  disclaimer:
    'Getij geeft een schatting op basis van eerdere cycli. Het is geen anticonceptie en geen medisch advies. Heb je veel pijn, een heel onregelmatige cyclus of twijfels? Bespreek het met je huisarts.',
};
