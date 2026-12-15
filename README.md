# Getij

Een rustige, warme cyclus-app voor haar, met een partnerweergave.
Webapp (PWA): werkt op iPhone vanaf het beginscherm, ook offline.

## Bestanden
- `index.html`, `css/`, `js/`, `icons/`, `manifest.json`, `sw.js`: de app
- `js/config.js`: Supabase-URL en publishable/anon key
- `supabase-schema.sql`: database en beveiliging, eenmalig uitvoeren in Supabase

## Privacy
- Al haar gegevens staan in `cycle_data`. Alleen zij kan die lezen.
- De partner ziet alleen `partner_share`: fase, cyclusdag, verwachte menstruatie en "wat ik nodig heb".
- Delen kan ze uitzetten in Instellingen.

## Updates
Na een wijziging: verhoog `VERSION` in `sw.js`, zodat telefoons de nieuwe versie ophalen.
