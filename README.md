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

## Spelers en selfies

De eerste keer loopt de app met je door naam, schijf en puntentelling. Elke speler kiest een selfie, een eigen foto of een van de buren. De selfie staat daarna op de schijf in het spel en in de animaties. Foto's blijven op het apparaat en gaan nergens heen. De camera werkt alleen via https en na toestemming.

## Beeld en geluid

- `js/lens.js`: de camera-afwerking. Scherptediepte, gloed, lichtstrepen, kleurgradatie, overgangen en het glas dat het 3D-beeld breekt.
- `js/regie.js`: per animatie de kleuren, camerashots, slow motion, showlicht, vonkenfonteinen en publieksgeluid.
- `js/fx.js`: vuur, rook, kaarsvlam, vonken en maan, gerekend met ruis.
- `js/stage.js`: decor, licht en de spiegelende vloer (een tweede camera onder de vloer; geen live ray tracing).
- `js/geluid.js`: alle geluiden worden in de browser gemaakt, er zitten geen opnames in.
- `js/glas.js`, `js/randen.js`: glazen bediening en de kleur achter de balken van Safari.

Alles wordt klaargezet terwijl de titel in beeld staat (`warm()` in `js/stage.js`): materialen, texturen, geluid en een snelheidsmeting. Het aantal echte lampen staat vast; een lamp in een rekwisiet is een `Gloeier` en leent er een. Voeg dus geen nieuwe `PointLight` toe, want dan moeten alle materialen midden in een film opnieuw worden berekend. Op tragere apparaten gaat eerst de spiegeling uit en daarna de scherpte omlaag. Die keuze blijft een dag bewaard. Met `?fps` achter het adres zie je tijdens een film de snelheid en de gekozen stand.

Bewegingen lopen door langs tussenhoudingen (`track()` in `js/actors.js`) en wat geen veer heeft, glijdt naar zijn nieuwe stand. Na een nieuwe export uit Blender: haal elk bestand door `gereedschap/haar-licht.mjs`, dat halveert het aantal driehoekjes in het haar.

## Opbouw

- `js/app.js` schermen en spelverloop, `js/rules.js` telling en keuze van de animatie
- `js/actors.js` personages en poses, `js/shows.js` de veertien animaties, `js/props.js` rekwisieten, `js/stage.js` decor en licht
- `js/geluid.js` alle geluiden, gemaakt met Web Audio
- `bron/` de Blender-scripts (Python, bpy 5.2) voor personages, textures, sjoelbak en icoon
- `lib/` three.js 0.170 (MIT) en meshoptimizer-decoder (MIT)
