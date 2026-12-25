# Sjoelcafé

Scoreapp voor sjoelen. Je tikt per vak de schijven in, de app telt de setjes en na elke beurt speelt Henk (poort 1) of een van zijn buren een 3D-animatie die past bij je score.

## Op je iPhone of iPad

1. Open de GitHub Pages-url in Safari.
2. Tik op de deelknop en kies **Zet op beginscherm**.
3. Open de app één keer met internet en wacht tot de eerste animatie is geweest. Daarna werkt hij ook offline.

Namen, scores en records blijven op het apparaat zelf.

## Lokaal draaien

Er is geen bouwstap: `python3 -m http.server` in deze map en dan `http://localhost:8000`.
Na een wijziging: `node gereedschap/maak-sw.mjs`, zodat apparaten de nieuwe versie ophalen.

## Welke animatie speelt er?

De bovenste regel die past wint. De grenzen staan in `js/rules.js`.

| Situatie | Animatie |
|---|---|
| 148 punten | Het café stijgt op |
| Persoonlijk record | Henks plakboek |
| 140 t/m 147 | Net niet! |
| Geen enkele schijf | Krekels |
| Vak 1 leeg | Tafel voor één |
| Vak 2, 3 of 4 leeg | De verkeerde deur |
| Alle vakken gelijk | Vier op een rij |
| 12 of meer in één vak | Volle bak |
| 120 t/m 139 | Polonaise |
| 100 t/m 119 | Het dweilorkest |
| 80 t/m 99 | Rondje van de zaak |
| 60 t/m 79 | Henk klapt mee |
| 40 t/m 59 | Eerst koffie |
| 1 t/m 39 | In slaap gesukkeld |

## Opbouw

- `js/app.js` schermen en spelverloop, `js/rules.js` telling en keuze van de animatie
- `js/actors.js` personages en poses, `js/shows.js` de veertien animaties, `js/props.js` rekwisieten, `js/stage.js` decor en licht
- `js/geluid.js` alle geluiden, gemaakt met Web Audio
- `bron/` de Blender-scripts (Python, bpy 5.2) voor personages, textures, sjoelbak en icoon
- `lib/` three.js 0.170 (MIT) en meshoptimizer-decoder (MIT)
