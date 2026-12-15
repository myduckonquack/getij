# Getij v2

Een rustige, warme cyclus-app voor haar, met een partnerweergave. Webapp (PWA) voor de iPhone: werkt vanaf het beginscherm, offline en met pushmeldingen.

## Bestanden
- `index.html`, `css/`, `js/`, `icons/`, `manifest.json`, `sw.js`: de app (naar GitHub)
- `supabase-schema.sql`: database v1 (al uitgevoerd)
- `supabase-v2.sql`: update naar v2 (lijstje, berichtjes, meldingen, account verwijderen)
- `supabase/functions/send-reminders/index.ts`: Edge Function die meldingen verstuurt

## Privacy
- Cyclusgegevens (`cycle_data`): alleen zij kan ze lezen (Row Level Security).
- Partner ziet alleen `partner_share`, met wat zij aanzet: fase, verwachting, behoeften, handleiding, energie/stemming vandaag, lijstje.
- Meldingen worden door de app ingepland; de server ziet alleen de tekst.
- Geen analytics, advertenties of trackers.

## Updates
Na een wijziging: verhoog `VERSION` in `sw.js`.
