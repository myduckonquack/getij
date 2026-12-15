// Getij · bibliotheek "Leren" — eigen artikelen, algemene informatie (geen medisch advies)
// Opbouw body: ['p', tekst] | ['h', kop] | ['ul', [punten]] | ['tip', tekst]
window.ARTICLES = {
  cats: {
    basis: 'De basis', fases: 'Fases', klachten: 'Klachten', pms: 'PMS & stemming',
    zelfzorg: 'Zelfzorg', voeding: 'Eten & bewegen', partner: 'Voor partners', huisarts: 'Naar de huisarts',
  },
  list: [
    {
      id: 'wat-is-cyclus', cat: 'basis', title: 'Wat er in een cyclus gebeurt', mins: 3, phases: [],
      intro: 'Je cyclus is meer dan alleen je menstruatie. Het is een ritme van hormonen dat je hele maand kleurt.',
      body: [
        ['p', 'Een cyclus begint op de eerste dag van je menstruatie en loopt tot de dag vóór de volgende. In die periode bereidt je lichaam zich elke keer voor op een mogelijke zwangerschap, en als die er niet komt, begint het opnieuw.'],
        ['h', 'Twee hoofdrolspelers'],
        ['p', 'Oestrogeen stijgt in de eerste helft en zorgt vaak voor meer energie en een helder hoofd. Na de eisprong neemt progesteron het over: dat werkt rustgevend, maar kan je ook trager en gevoeliger maken. Vlak voor je menstruatie dalen beide.'],
        ['h', 'Vier fases'],
        ['ul', ['Menstruatie: het baarmoederslijmvlies laat los.', 'Folliculaire fase: een eiblaasje rijpt, oestrogeen stijgt.', 'Eisprong: een eicel komt vrij.', 'Luteale fase: progesteron stijgt, en daalt weer als er geen zwangerschap is.']],
        ['tip', 'Getij gebruikt deze fases om uit te leggen waarom je je op een dag voelt zoals je je voelt. Het is een gids, geen voorschrift.'],
      ],
    },
    {
      id: 'normaal', cat: 'basis', title: 'Wat is een "normale" cyclus?', mins: 3, phases: [],
      intro: 'Spoiler: bijna niemand heeft het schoolboekvoorbeeld van precies 28 dagen.',
      body: [
        ['p', 'In grote onderzoeken met app-gegevens heeft maar een klein deel van de cycli precies 28 dagen. Het gemiddelde ligt rond de 29 dagen, en een lengte tussen ongeveer 24 en 35 dagen geldt als gewoon.'],
        ['p', 'Ook binnen één persoon schommelt het. Een paar dagen verschil tussen maanden is heel normaal. Stress, reizen, ziekte, slecht slapen of flink afvallen kunnen een cyclus verschuiven.'],
        ['h', 'En de menstruatie zelf?'],
        ['p', 'Die duurt meestal tussen de 3 en 7 dagen. De eerste dagen zijn vaak het zwaarst.'],
        ['tip', 'Daarom rekent Getij met jóuw gemiddelde en laat het een marge zien in plaats van één harde datum.'],
      ],
    },
    {
      id: 'voorspelling', cat: 'basis', title: 'Hoe Getij voorspelt (en waar de grenzen liggen)', mins: 2, phases: [],
      intro: 'Een eerlijk kijkje onder de motorkap.',
      body: [
        ['p', 'Getij kijkt naar je laatste zes cycli. Recente cycli tellen zwaarder mee, omdat je lichaam verandert. Hoe meer je cycli op elkaar lijken, hoe zekerder de voorspelling, en dat zie je terug in de tekst onder de ring.'],
        ['p', 'De eisprong schat Getij op ongeveer twee weken vóór je volgende menstruatie. In werkelijkheid valt die lang niet altijd op dezelfde dag. Daarom zijn vruchtbare dagen in Getij altijd een ruime schatting, en staat die functie standaard uit.'],
        ['tip', 'Een kalender-app is nooit betrouwbaar genoeg als anticonceptie.'],
      ],
    },
    {
      id: 'fase-menstruatie', cat: 'fases', title: 'Je binnenwinter: de menstruatie', mins: 3, phases: ['menstruatie'],
      intro: 'Je hormonen staan op hun laagste punt. Je lichaam vraagt om rust, en dat mag je geven.',
      body: [
        ['p', 'Tijdens je menstruatie trekt de baarmoeder samen om het slijmvlies af te voeren. Dat kan krampen geven in je buik of onderrug. Door het lage hormoonpeil voelen veel vrouwen zich moe of in zichzelf gekeerd.'],
        ['h', 'Wat vaak helpt'],
        ['ul', ['Warmte op buik of rug.', 'Rustig bewegen: wandelen, stretchen, yoga.', 'Genoeg drinken en regelmatig eten.', 'Je agenda wat leger houden als het kan.']],
        ['p', 'Sommige vrouwen merken juist dat ze na de eerste dag opluchting voelen: de spanning van de week ervoor zakt weg.'],
      ],
    },
    {
      id: 'fase-folliculair', cat: 'fases', title: 'Je binnenlente: nieuwe energie', mins: 2, phases: ['folliculair'],
      intro: 'Na je menstruatie klimt oestrogeen omhoog. Veel vrouwen voelen zich frisser en ondernemender.',
      body: [
        ['p', 'In deze fase rijpt een eiblaasje in je eierstok. Oestrogeen stijgt en dat gaat vaak samen met meer energie, zin in nieuwe dingen en een betere stemming.'],
        ['ul', ['Goed moment om plannen te maken of iets nieuws te leren.', 'Je herstelt vaak sneller van inspanning.', 'Sociale afspraken voelen lichter.']],
        ['tip', 'Gebruik de energie, maar plan je komende luteale fase niet alvast vol.'],
      ],
    },
    {
      id: 'fase-eisprong', cat: 'fases', title: 'Je binnenzomer: rond de eisprong', mins: 2, phases: ['eisprong'],
      intro: 'Oestrogeen piekt. Je voelt je misschien op je best, sociaal en vol zelfvertrouwen.',
      body: [
        ['p', 'Rond de eisprong komt een eicel vrij. Sommige vrouwen voelen dat als een steekje aan één kant van de onderbuik; dat heet middenpijn en is meestal onschuldig.'],
        ['p', 'Je lichaamstemperatuur stijgt na de eisprong licht. Ook de afscheiding verandert vaak: helderder en rekbaarder rond de eisprong.'],
        ['tip', 'Fijn moment voor presentaties, lastige gesprekken of een avond met vrienden.'],
      ],
    },
    {
      id: 'fase-luteaal', cat: 'fases', title: 'Je binnenherfst: de luteale fase', mins: 3, phases: ['luteaal'],
      intro: 'Progesteron neemt het over. Tijd om naar binnen te keren.',
      body: [
        ['p', 'Na de eisprong maakt het lichaam progesteron aan. Dat werkt kalmerend, maar kan ook zorgen voor een opgeblazen gevoel, gevoelige borsten en meer trek. In de laatste dagen dalen de hormonen, en dan kan PMS de kop opsteken.'],
        ['h', 'Wat vaak helpt'],
        ['ul', ['Regelmatig eten met genoeg vezels en eiwit.', 'Minder cafeïne en alcohol.', 'Vaker nee zeggen.', 'Iets meer slaap inplannen.']],
        ['tip', 'Merk je dat je in deze fase sneller geïrriteerd bent? Dat ben jij niet "die zeurt", dat zijn je hormonen. Mildheid helpt.'],
      ],
    },
    {
      id: 'krampen', cat: 'klachten', title: 'Menstruatiepijn: wat werkt?', mins: 4, phases: ['menstruatie'],
      intro: 'Krampen zijn heel gewoon, maar je hoeft ze niet stoïcijns te verduren.',
      body: [
        ['p', 'Menstruatiekrampen ontstaan doordat de baarmoeder samentrekt. Stoffen die dat aansturen (prostaglandines) zijn de eerste dagen het hoogst, daarom is dag 1 en 2 vaak het zwaarst.'],
        ['h', 'Dingen die je zelf kunt doen'],
        ['ul', ['Warmte: een kruik, warmtepleister of warme douche.', 'Bewegen: een wandeling of rustig fietsen kan de pijn verminderen.', 'Een pijnstiller uit de drogist, volgens de bijsluiter. Begin op tijd, liever niet pas als de pijn op z\'n hevigst is.', 'Rust en ontspanning, bijvoorbeeld met de ademoefening in Getij.']],
        ['h', 'Wanneer naar de huisarts?'],
        ['p', 'Als de pijn zo erg is dat je niet naar school of werk kunt, als pijnstillers niet genoeg helpen, of als de pijn de laatste tijd erger is geworden. Ook pijn bij het vrijen of buiten je menstruatie is iets om te bespreken.'],
        ['tip', 'Noteer je pijnscore in de check-in. Het overzicht voor de huisarts laat dan precies zien hoe het zit.'],
      ],
    },
    {
      id: 'hoofdpijn-migraine', cat: 'klachten', title: 'Hoofdpijn en migraine rond je menstruatie', mins: 3, phases: ['menstruatie', 'luteaal'],
      intro: 'De daling van oestrogeen vlak voor je menstruatie kan hoofdpijn uitlokken.',
      body: [
        ['p', 'Sommige vrouwen krijgen in de dagen vlak voor of tijdens hun menstruatie vaker hoofdpijn of migraine. De snelle daling van oestrogeen speelt daarbij waarschijnlijk een rol.'],
        ['ul', ['Houd bij wanneer het gebeurt. Een patroon helpt jou en je huisarts.', 'Regelmatig eten, drinken en slapen maakt je minder gevoelig.', 'Ken je eigen voorboden en neem op tijd rust.']],
        ['tip', 'Getij heeft migraine als aparte keuze in de check-in, want migraine is iets anders dan gewone hoofdpijn.'],
      ],
    },
    {
      id: 'hevig', cat: 'klachten', title: 'Hoeveel bloedverlies is te veel?', mins: 3, phases: ['menstruatie'],
      intro: 'Het is lastig in te schatten. Deze signalen helpen.',
      body: [
        ['p', 'Hoeveel bloed je verliest verschilt per persoon. Het wordt pas een probleem als het je dagelijks leven beperkt of als je er moe of duizelig van wordt.'],
        ['h', 'Signalen van veel bloedverlies'],
        ['ul', ['Je moet vaker dan elke 1 à 2 uur verschonen.', 'Je moet \'s nachts je bed uit om te verschonen of je lekt door.', 'Je verliest stolsels groter dan een muntstuk.', 'Je menstruatie duurt langer dan 8 dagen.', 'Je bent vaak moe, duizelig of kortademig.']],
        ['p', 'Herken je dit? Bespreek het met je huisarts. Veel bloedverlies is goed te behandelen, en bloedarmoede wil je voorkomen.'],
      ],
    },
    {
      id: 'pms', cat: 'pms', title: 'PMS: meer dan "een slecht humeur"', mins: 4, phases: ['luteaal'],
      intro: 'Klachten in de dagen voor je menstruatie zijn echt, en je kunt er iets aan doen.',
      body: [
        ['p', 'Veel vrouwen hebben milde klachten in de week voor hun menstruatie: gevoelige borsten, een opgeblazen gevoel, prikkelbaarheid, somberheid of trek. Als die klachten zo heftig zijn dat je dagelijks leven eronder lijdt, spreken artsen van PMS.'],
        ['p', 'Kenmerkend is de timing: de klachten zitten in de tweede helft van je cyclus en verdwijnen kort nadat je menstruatie begint.'],
        ['h', 'Wat kan helpen'],
        ['ul', ['Regelmatig bewegen.', 'Vaste eet- en slaaptijden.', 'Minder alcohol en cafeïne.', 'Je omgeving inlichten, zodat je minder hoeft uit te leggen.']],
        ['tip', 'Een huisarts vraagt vaak om een paar cycli een klachtendagboek bij te houden. Dat doe je in Getij al met de check-in.'],
      ],
    },
    {
      id: 'stemming', cat: 'pms', title: 'Waarom je stemming meebeweegt', mins: 3, phases: ['luteaal', 'menstruatie'],
      intro: 'Hormonen beïnvloeden stoffen in je hersenen die je stemming regelen.',
      body: [
        ['p', 'Oestrogeen en progesteron werken samen met stoffen als serotonine. Als je hormonen schommelen, kan je stemming dat ook doen. Dat verklaart waarom je je op dezelfde momenten in je cyclus vaak hetzelfde voelt.'],
        ['p', 'Die voorspelbaarheid is eigenlijk goed nieuws: als je weet dat het eraan komt, kun je je erop voorbereiden en het minder persoonlijk opvatten.'],
        ['tip', 'Kijk in Inzicht bij "Jouw patronen": daar zie je na een paar cycli welke gevoelens bij welke fase horen.'],
      ],
    },
    {
      id: 'pmdd', cat: 'pms', title: 'Als het echt zwaar wordt', mins: 2, phases: ['luteaal'],
      intro: 'Bij een klein deel van de vrouwen zijn de klachten voor de menstruatie heel heftig.',
      body: [
        ['p', 'Sommige vrouwen voelen zich in de dagen voor hun menstruatie zó somber, angstig of prikkelbaar dat werk, relaties of het dagelijks leven er flink onder lijden. Dat heet PMDD, een ernstige vorm van premenstruele klachten.'],
        ['p', 'Herken je dit, praat er dan met je huisarts over. Er zijn behandelingen die helpen, en je hoeft het niet alleen te dragen.'],
        ['tip', 'Voel je je op enig moment zo slecht dat je niet meer verder wilt? Bel dan direct je huisarts of 113 (0800-0113).'],
      ],
    },
    {
      id: 'slaap', cat: 'zelfzorg', title: 'Beter slapen door je cyclus heen', mins: 2, phases: ['luteaal', 'menstruatie'],
      intro: 'Je slaap verandert mee met je hormonen.',
      body: [
        ['p', 'In de luteale fase stijgt je lichaamstemperatuur licht. Daardoor slapen sommige vrouwen onrustiger, vooral in de dagen voor hun menstruatie.'],
        ['ul', ['Houd je slaapkamer koel.', 'Vaste bedtijden helpen je ritme.', 'Laat zware maaltijden en alcohol laat op de avond liever staan.', 'Een warme douche voor het slapen kan je helpen ontspannen.']],
      ],
    },
    {
      id: 'ademen', cat: 'zelfzorg', title: 'Ademen tegen spanning en pijn', mins: 2, phases: [],
      intro: 'Rustig ademen is een van de snelste manieren om je lichaam te kalmeren.',
      body: [
        ['p', 'Als je pijn hebt of gespannen bent, ga je vaak hoog en snel ademen. Door bewust langzaam en diep te ademen, geef je je zenuwstelsel het signaal dat het veilig is.'],
        ['ul', ['Adem vier tellen in door je neus.', 'Adem vier tellen uit door je mond.', 'Leg eventueel een hand op je buik en voel hem bewegen.', 'Doe dit een minuut lang.']],
        ['tip', 'Op het startscherm van Getij vind je "Even ademen", met een cirkel die je tempo aangeeft.'],
      ],
    },
    {
      id: 'mild', cat: 'zelfzorg', title: 'Mild zijn voor jezelf', mins: 2, phases: [],
      intro: 'Je bent geen machine die elke dag hetzelfde presteert. Dat hoeft ook niet.',
      body: [
        ['p', 'Veel vrouwen verwachten van zichzelf dat ze elke dag even energiek, sociaal en productief zijn. Maar je lichaam werkt in een ritme. Dagen met minder energie zijn geen falen, maar een deel van dat ritme.'],
        ['p', 'Als je weet in welke fase je zit, kun je je planning en je verwachtingen erop afstemmen. Grote dingen in je energieke weken, rust in je stille weken, waar dat kan.'],
      ],
    },
    {
      id: 'ijzer', cat: 'voeding', title: 'Eten dat je ondersteunt', mins: 3, phases: ['menstruatie', 'luteaal'],
      intro: 'Geen dieet, wel een paar handige weetjes.',
      body: [
        ['p', 'Tijdens je menstruatie verlies je ijzer. Bij flink bloedverlies is het fijn om extra ijzerrijk te eten: peulvruchten, volkorenproducten, groene bladgroenten, noten en (als je dat eet) vlees of vis. Vitamine C, bijvoorbeeld uit fruit, helpt bij de opname.'],
        ['p', 'In de luteale fase heb je vaak meer trek. Dat is normaal: je lichaam verbruikt dan iets meer energie. Regelmatig eten met vezels en eiwit houdt je bloedsuiker stabieler, en dat helpt tegen dips.'],
        ['tip', 'Zin in chocolade? Pure chocolade bevat ook nog wat magnesium. Genieten mag.'],
      ],
    },
    {
      id: 'bewegen', cat: 'voeding', title: 'Bewegen met je cyclus mee', mins: 3, phases: [],
      intro: 'Je hoeft je sport niet om je cyclus heen te plannen, maar luisteren naar je lijf helpt.',
      body: [
        ['p', 'Er is geen bewijs dat je per fase een strak sportschema moet volgen. Wel merken veel vrouwen verschil in hoe ze zich voelen.'],
        ['ul', ['Folliculair en rond de eisprong: vaak meer energie voor intensievere training.', 'Luteaal: misschien iets zwaarder; duur en kracht gaan vaak prima, maar wees mild als het tegenvalt.', 'Menstruatie: rustig bewegen kan krampen juist verminderen. Voel je je goed, dan kun je gewoon trainen.']],
        ['tip', 'Houd je energie bij in de check-in. Na een paar cycli zie je in Inzicht wanneer jij je sterkst voelt.'],
      ],
    },
    {
      id: 'partner-begrijpen', cat: 'partner', title: 'Haar cyclus in vijf minuten', mins: 3, phases: [], partner: true,
      intro: 'Voor partners: wat je moet weten om echt te snappen wat er speelt.',
      body: [
        ['p', 'Haar cyclus duurt meestal zo\'n vier weken en bestaat uit vier fases. In elke fase veranderen haar hormonen, en dat heeft invloed op haar energie, slaap, eetlust en stemming.'],
        ['ul', ['Menstruatie: weinig energie, soms veel pijn. Rust en zorg helpen.', 'Folliculair: energie komt terug, zin in plannen.', 'Rond de eisprong: vaak op haar best, sociaal en energiek.', 'Luteaal: meer behoefte aan rust, soms gevoeliger of prikkelbaar.']],
        ['tip', 'Haar humeur ligt niet aan jou. Maar hoe jij reageert, maakt wel verschil.'],
      ],
    },
    {
      id: 'partner-steunen', cat: 'partner', title: 'Hoe je echt helpt (en wat je beter niet zegt)', mins: 3, phases: [], partner: true,
      intro: 'Kleine dingen maken het grootste verschil.',
      body: [
        ['h', 'Wel doen'],
        ['ul', ['Vraag wat ze nodig heeft, en kijk wat ze in Getij heeft aangegeven.', 'Neem dingen uit handen zonder dat ze erom hoeft te vragen.', 'Zorg dat er voorraad in huis is: tampons of verband, pijnstillers, iets lekkers.', 'Geef ruimte als ze dat aangeeft, zonder het persoonlijk op te vatten.']],
        ['h', 'Liever niet'],
        ['ul', ['"Ben je ongesteld ofzo?" als reactie op een emotie.', 'Haar pijn kleiner maken: "valt toch wel mee?"', 'Ongevraagd advies over wat ze anders moet doen.']],
        ['tip', 'In jouw Getij-scherm staan elke fase een paar concrete acties. Afvinken mag: zij ziet dat je eraan denkt.'],
      ],
    },
    {
      id: 'partner-pijn', cat: 'partner', title: 'Als zij veel pijn heeft', mins: 2, phases: ['menstruatie'], partner: true,
      intro: 'Wat je kunt doen als de krampen er hard in hakken.',
      body: [
        ['ul', ['Maak een kruik of warmtepleister klaar.', 'Zet thee of haal iets te drinken.', 'Vraag of ze een pijnstiller wil.', 'Neem de taken van vandaag over.', 'Wees er gewoon, zonder het op te willen lossen.']],
        ['p', 'Is de pijn zo erg dat ze niet kan werken of slapen, of wordt het steeds erger? Moedig haar dan aan om naar de huisarts te gaan, en bied aan om mee te gaan.'],
      ],
    },
    {
      id: 'huisarts-wanneer', cat: 'huisarts', title: 'Wanneer ga je naar de huisarts?', mins: 3, phases: [],
      intro: 'Veel vrouwen lopen te lang door met klachten. Dat hoeft niet.',
      body: [
        ['p', 'Een menstruatie hoort niet je leven op zijn kop te zetten. Maak een afspraak bij je huisarts als je een van deze dingen herkent:'],
        ['ul', ['Zoveel pijn dat je niet kunt werken, studeren of slapen.', 'Veel bloedverlies of een menstruatie langer dan 8 dagen.', 'Bloedverlies tussen menstruaties door of na het vrijen.', 'Je cyclus is ineens heel anders dan je gewend bent.', 'Je bent meer dan 3 maanden niet ongesteld geweest (en niet zwanger).', 'Klachten voor je menstruatie die je dagelijks leven ernstig verstoren.']],
        ['tip', 'Betrouwbare informatie vind je op Thuisarts.nl, geschreven door huisartsen.'],
      ],
    },
    {
      id: 'huisarts-voorbereiden', cat: 'huisarts', title: 'Zo bereid je een afspraak voor', mins: 2, phases: [],
      intro: 'Met goede gegevens haal je meer uit tien minuten bij de huisarts.',
      body: [
        ['ul', ['Maak in Getij onder Inzicht het "Overzicht voor de huisarts" en neem het mee of bewaar het als PDF.', 'Schrijf je belangrijkste vraag op: wat wil je weten of bereiken?', 'Vertel hoe de klachten je dagelijks leven beïnvloeden, niet alleen wat je voelt.', 'Neem eventueel iemand mee.']],
        ['p', 'Een huisarts vraagt vaak naar de eerste dag van je laatste menstruatie, hoe lang je cyclus is, hoeveel je bloedt en hoeveel pijn je hebt. Dat staat allemaal in het overzicht.'],
      ],
    },
  ],
};
