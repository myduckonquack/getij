// Getij · teksten per fase
window.CONTENT = {
  phases: {
    menstruatie: {
      name: 'Menstruatie',
      season: 'Binnenwinter',
      color: 'var(--c-mens)',
      body:
        'Je hormonen zijn op hun laagst. Het baarmoederslijmvlies laat los, en dat kan gepaard gaan met krampen, vermoeidheid en een lager energiepeil.',
      self: [
        'Rust is geen luxe nu. Plan minder als dat kan.',
        'Warmte op je buik of onderrug helpt veel vrouwen bij krampen.',
        'IJzerrijk eten (peulvruchten, groene groenten, vlees) vult aan wat je verliest.',
        'Rustig bewegen, zoals wandelen of stretchen, kan krampen verlichten.',
      ],
      partner: [
        'Vraag wat ze nodig heeft in plaats van te raden. Kijk ook naar haar lijstje hieronder.',
        'Neem iets uit handen: koken, boodschappen, de afwas.',
        'Zorg voor warmte: een kruik, thee, een dekentje op de bank.',
        'Minder energie is geen desinteresse. Neem het niet persoonlijk.',
      ],
    },
    folliculair: {
      name: 'Folliculaire fase',
      season: 'Binnenlente',
      color: 'var(--c-foll)',
      body:
        'Oestrogeen stijgt weer. Veel vrouwen merken dat hun energie, zin in nieuwe dingen en helderheid in het hoofd terugkomen.',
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
      name: 'Rond de eisprong',
      season: 'Binnenzomer',
      color: 'var(--c-ovu)',
      body:
        'Oestrogeen piekt en er komt een eicel vrij. Veel vrouwen voelen zich nu energiek, sociaal en zelfverzekerd. Sommigen hebben wat lichte pijn aan één kant van de onderbuik.',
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
      name: 'Luteale fase',
      season: 'Binnenherfst',
      color: 'var(--c-lut)',
      body:
        'Progesteron neemt het over. In de dagen voor de menstruatie dalen de hormonen weer. Dat kan zorgen voor PMS: gevoeligheid, prikkelbaarheid, trek, een opgeblazen gevoel of slechter slapen.',
      self: [
        'Wees mild voor jezelf als je je gevoeliger voelt. Het is hormonaal, niet "aanstellen".',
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

  flow: [
    { id: 'geen', label: 'Geen' },
    { id: 'spotting', label: 'Spotting' },
    { id: 'licht', label: 'Licht' },
    { id: 'gemiddeld', label: 'Gemiddeld' },
    { id: 'hevig', label: 'Hevig' },
  ],
  symptoms: [
    'Krampen', 'Hoofdpijn', 'Rugpijn', 'Gevoelige borsten', 'Opgeblazen',
    'Misselijk', 'Moe', 'Puistjes', 'Trek', 'Slecht geslapen', 'Darmklachten', 'Duizelig',
  ],
  moods: [
    'Rustig', 'Blij', 'Energiek', 'Gevoelig', 'Prikkelbaar', 'Somber', 'Angstig', 'Emotioneel',
  ],
  energy: ['Leeg', 'Laag', 'Oké', 'Goed', 'Vol'],
  needs: [
    '🫖 Thee', '🔥 Een kruik', '🍫 Chocolade', '🤗 Een knuffel', '🛋️ Samen op de bank',
    '🌿 Ruimte voor mezelf', '😴 Rust', '🍝 Lekker eten halen', '🧺 Hulp in huis',
    '🚶‍♀️ Samen wandelen', '💬 Even praten', '📅 Geen grote plannen',
  ],

  disclaimer:
    'Getij geeft een schatting op basis van eerdere cycli. Het is geen anticonceptie en geen medisch advies. Heb je veel pijn, een heel onregelmatige cyclus of twijfels? Bespreek het met je huisarts.',
};
