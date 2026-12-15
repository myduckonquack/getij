# Getij v3

Een rustige, warme cyclus-app voor haar, met een partnerweergave. Webapp (PWA) voor de iPhone: werkt vanaf het beginscherm, offline en met pushmeldingen.

## Wat zit erin
- Welkomstschermen, startscherm met fase-illustratie, dagelijkse zin, geanimeerde cyclusring en snelknoppen
- Zorgmodus tijdens de menstruatie, cyclusweerbericht, terugblik na elke cyclus
- Check-in (bloeding, pijn 0–10, pijnstiller, klachten incl. migraine, stemming, energie, slaap), kalender, patronen, huisartsverslag
- Bibliotheek "Leren" met 23 eigen artikelen
- Samen: berichtjes, gedeeld lijstje, "mijn handleiding", instelbaar delen; partner: lieve acties per fase
- Pushmeldingen, pincode, donker thema, Flo-import, back-up, account verwijderen

## Bestanden
- App: `index.html`, `css/`, `js/`, `icons/`, `manifest.json`, `sw.js`
- Database: `supabase-schema.sql` (v1) en `supabase-v2.sql` (v2) — beide al uitgevoerd
- Meldingen: `supabase/functions/send-reminders/index.ts` — al online

## Updates
Na een wijziging: verhoog `VERSION` in `sw.js`.
