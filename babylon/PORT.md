# Kačeny → Babylon.js: mapa portu

Webový klient Kačen v TypeScriptu nad Babylon.js. Zdroj pravdy je Flutter appka v kořeni repa
(pravidla v `lib/config/` a `lib/game/logic/`). Plán: `DevConventions/Prompts/06-PLAN-babylon-web.md`,
kostra ze šablony `DevConventions/templates/babylon`, vzor: `ChrestysSkatepark/babylon` (RattleRamp).
Stav: **F4 (vydání) hotovo**: celá hra bez nákupů a online žebříčků, PWA manifest a ikony, `docs/babylon.md`. Hostování: GitHub Pages repa, hra pod `/play/`, `docs/` (privacy, support) zůstává v kořeni.

## Úrovně parity

- **P0**: diskrétní pravidla (skóre, combo, zásobník, gesto přebití, výběr cíle), shoda přes zlaté vektory z Dartu.
- **P1**: spojitý pohyb (dráhy letu, pád, historie poloh): zlaté vektory na 1e-9, v praxi přesně (viz Odchylky 1).
- **P2**: vzhled: stejná scéna (obloha, slunce, kopce, rybník), stejné vektorové kachny, HUD. Ne pixel po pixelu.

## Vrstvy

| Složka | Obsah | Hlídá |
|---|---|---|
| `src/rules/` | čistá pravidla: config, dráhy, historie, zásah, zásobník, skóre, spawner, celé kolo (`round.ts`) | ESLint: bez Babylonu, DOM, `game/`, `ui/` |
| `src/game/` | Babylon scéna (ortografická kamera v pt, y dolů), herní smyčka s pevným krokem 1/120 s, vstup | — |
| `src/ui/` | DOM a Canvas 2D: HUD, konec kola, efekty, kreslení kachen a pozadí | ESLint: bez Babylonu a `game/` |

## Mapa Dart → TS po souborech

### Čistý Dart (`lib/config` + `lib/game/logic` 834 ř. bez Flutteru a Flame; paleta a skiny jen s `dart:ui`) → `src/rules/`

| Dart | ř. | TS | Parita | Stav |
|---|---|---|---|---|
| `lib/config/game_config.dart` | 255 | `game-config.ts` + `generated/game-config.json` | P0 | F0: hodnoty dumpuje Dart, ne ručně |
| `lib/game/logic/flight_path.dart` | 147 | `flight-path.ts` | P1 | F1, vektory pevných tvarů i `FlightPath.random` |
| `lib/game/logic/position_history.dart` | 77 | `position-history.ts` | P1 | F0, vektory |
| `lib/game/logic/hit_resolver.dart` | 90 | `hit-resolver.ts` | P0 | F0, testy podle `test/logic/hit_resolver_test.dart` |
| `lib/game/logic/magazine.dart` | 56 | `magazine.ts` | P0 | F0, vektory |
| `lib/game/logic/score_keeper.dart` | 62 | `score-keeper.ts` | P0 | F0, vektory |
| `lib/game/logic/reload_swipe.dart` | 53 | `reload-swipe.ts` | P0 | F0, vektory |
| `lib/game/logic/spawner.dart` | 94 | `spawner.ts` | P0 | F1, vektory celého kola včetně rychlostí (`LcgRandom`) |
| `lib/game/render/palette.dart` | 39 | `ui/generated/palette.ts` | P2 | F0, `npm run gen` čte zdroják (`dart:ui` v Dart VM neběží) |
| `lib/game/skins/skin.dart`, `skin_catalog.dart` (generovaný) | 176 | `ui/generated/skins.ts` (`npm run gen` čte zdroják) | P0 | F3b, jen balíček zdarma |

### Flame (`lib/game/` + `render/duck_painter.dart`, 1 431 ř.) → `src/rules/round.ts` + `src/game/`

| Dart | ř. | TS | Stav |
|---|---|---|---|
| `kaceny_game.dart` | 389 | `rules/round.ts` (průběh kola, spawn, střelba, pauza) + `game/main.ts` (smyčka, vstup) | F2 |
| `components/duck_component.dart` | 170 | `rules/round.ts` (`Duck`: let, pád, únik) + `game/scene.ts` | F0 |
| `components/target_component.dart` | 34 | `Duck` implementuje `HitTarget` | F0 |
| `components/edge_duck_component.dart` | 156 | `rules/edge-duck.ts`, kreslí se na FX canvas s ořezem (viz Odchylky 6) | F2 |
| `components/effects.dart` | 148 | `ui/fx.ts` (kroužek, body, peří) | F3a |
| `components/scenery.dart` | 223 | `ui/backdrop.ts`, mraky v `game/scene.ts`, rákosí `ui/reeds.ts` na FX canvasu | F3a |
| `components/debug_overlay.dart` | 76 | `ui/debug.ts`, zapíná `?debug` | F2 |
| `render/duck_painter.dart` | 216 | `ui/duck-paint.ts` (`DuckPainter` a `EdgeDuckPainter` 1:1) | F2 |
| `hud_state.dart` | 19 | `ui/hud.ts` (`HudState`) | F0 |

### Flutter UI (`lib/ui/`, 1 566 ř.) → `src/ui/` (DOM + CSS)

| Dart | ř. | Stav |
|---|---|---|
| `hud.dart` | 274 | `ui/hud.ts`: čas, skóre, combo, pás nábojů, přebíjení, pulz odpočtu, tlačítko pauzy (F2) |
| `game_screen.dart` | 172 | vstup na pointer-down; pauza tlačítkem, Esc/P a při opuštění karty (F2) |
| `game_over_overlay.dart` | 223 | `ui/screens.ts`: skóre, nový rekord, nejlepší, přesnost, série, iniciály do top 20, Znovu, Žebříček, Menu (F3a) |
| `menu_screen.dart` | 168 | `ui/screens.ts` + `ui/menu-art.ts` (kachny a vykukující hlava); Skiny v F3b, online žebříček se vypouští |
| `pause_overlay.dart` | 52 | `ui/screens.ts` (F2) |
| `settings_screen.dart` | 48 | zvuk, vibrace (jen kde je `navigator.vibrate`), automatické přebíjení (F3a); obnovení nákupů a debug se vypouští |
| `skins_screen.dart` | 440 | `ui/screens.ts`: 13 skinů (původní + 12 zdarma), bez nákupů, odkaz na appku (F3b) |
| `leaderboard_screen.dart` | 138 | `ui/screens.ts`, jen místní seznam bez záložky Online (F3a) |
| `theme.dart` | 51 | CSS proměnné v `ui/style.css` |

### Služby (`lib/services/`, 576 ř.)

| Dart | Web |
|---|---|
| `settings.dart` (shared_preferences) | `ui/settings.ts`, `localStorage` (F2); bez úložiště hraje s výchozími |
| `sfx.dart`, `sfx_catalog.dart` (flame_audio) | `ui/sfx.ts`: Web Audio, stejné WAV, načtené po prvním snímku, odemčené prvním ťuknutím (F3a) |
| `haptics.dart` | `ui/sfx.ts`: `navigator.vibrate` 10/25 ms, kde je, jinak nic (F3a) |
| `leaderboard/local_leaderboard.dart` | `ui/leaderboard.ts`, `localStorage`, testy podle `local_leaderboard_test.dart` (F3a) |
| `leaderboard/games_services_leaderboard.dart` | **vypouští se** (Game Center / Play Games na webu nejsou) |
| `skin_store.dart` (in_app_purchase) | **vypouští se**: na webu jen balíček zdarma |

## Zlaté vektory

`dart run tool/dump_vectors.dart` (z kořene repa, po `flutter pub get`). CI job `golden` je přegeneruje a porovná celé
`babylon/test/golden/` a `babylon/src/rules/generated/` bajt po bajtu.

| Soubor | Co pokrývá |
|---|---|
| `flight-path.json` | 24 drah (4 druhy × 6), polohy po 0,1 s do 3 s |
| `flight-random.json` | 24 drah z `FlightPath.random` se seedem: druh a polohy po 0,1 s do 2 s |
| `history.json` | 10 historií se stejnými i rostoucími časy, dotazy mimo rozsah i mezi vzorky |
| `magazine.json` | 10 sekvencí výstřel / přebití / čas, stav po každém kroku |
| `score.json` | 20 sérií zásahů a minutí: body za každý, skóre, nejdelší série |
| `spawner.json` | 3 celá kola s náhodným `dt`: v kterém kroku přijde která kachna a s jakou rychlostí, kdy edge kachna |
| `swipe.json` | 60 vektorů gesta přebití |
| `generated/game-config.json` | všechny výchozí hodnoty `GameConfig` (TS je importuje) |

## Funkce

Jedna řádka na funkci = jedno video (plán 06, kap. 5a). Id funkce = `?demo=<id>` (F2).

| Id | Funkce | W | F |
|---|---|---|---|
| `tap` | ťuknutí sestřelí kachnu, pád s rotací, body nad ní | | |
| `precision` | zásah do kachny = přesný (+2, zlatě), do okraje = obyčejný | | |
| `sizes` | čtyři velikosti: malá a vzdálená = víc bodů | | |
| `paths` | dráhy: rovně, šikmo s odrazem, vlnovka, střemhlav | | |
| `combo` | série zásahů ×1,5 a ×2, minutí sérii smaže | | |
| `reload` | 8 nábojů, přebití tahem dolů nebo ťuknutím na pás | | |
| `edge-duck` | kachna vykoukne z okraje, 5 bodů | | |
| `phases` | tři fáze kola: víc a rychlejších kachen | | |
| `countdown` | posledních 10 s pípá a čas zčervená | | |
| `game-over` | konec kola: skóre, přesnost, série | | |
| `skins` | skiny zdarma (12 stylů) | | |
| `leaderboard` | místní žebříček | | |
| `web-play` | odkaz z olin.now → hraje se za pár vteřin | | |

## Co se na webu vypouští

- **Nákupy skinů** (`in_app_purchase`, 100 placených skinů v 8 balíčcích): na webu jen balíček zdarma, bez obchodu. Placené
  skiny by na webu byly zadarmo a assety by měly 20 MB.
- **Žebříčky obchodů** (Game Center, Play Games): jen místní žebříček.
- **Haptika** tam, kde prohlížeč neumí `navigator.vibrate` (iOS Safari).

## Assety

| Co | Velikost | Web |
|---|---|---|
| `assets/skins/` placené balíčky (100 skinů) | 19,9 MB | ne |
| `assets/skins/` balíček zdarma (12 skinů, z toho 2 animované) | 2,3 MB | F3b, dotahuje se až po otevření Skinů nebo výběru skinu |
| `assets/audio/` (11 WAV) | 0,4 MB | F3a, po prvním snímku |
| vektorová kachna a scéna | kód | F0, výchozí |

PWA ikony (`public/icons/`, 64 kB) jsou zmenšené z `assets/icon/icon.png` a jsou v gitu.

`npm run assets` kopíruje před buildem, v gitu je jen Flutter kopie: zvuky a balíček zdarma (41 souborů).

## Měření F0 (lokálně, 23. 11. 2026)

Chromium headless, viewport 430×932, mediány ze 3 běhů. Pomalá síť = 4 Mbit/s, RTT 100 ms, CPU ×4.
Flutter web = `flutter build web --release` v zahozené kopii (repo nemá platformu web).

| | Flutter web | Babylon spike |
|---|---|---|
| Build | 63 MB (z toho 22 MB skiny) | 1,5 MB |
| Přeneseno do 1. snímku | 5,3 MB | 0,30 MB |
| 1. snímek, rychlá síť | 0,70 s | 0,21 s |
| 1. snímek, pomalá síť + CPU ×4 | 11,5 s | 1,2 s |

Měření na telefonu zbývá.

## Měření F4 (lokálně, 10. 12. 2026)

Celá hra (menu, obrazovky, zvuky, skiny), stejná metoda, mediány ze 3 běhů, Chromium headless na Metalu.
Zvuky se stahují až po prvním snímku, skiny až po otevření Skinů, takže do 1. snímku nejdou.

| | menu (`/play/`) | rovnou kolo (`?play`) |
|---|---|---|
| Přeneseno do 1. snímku | 0,31 MB | 0,31 MB |
| 1. snímek, rychlá síť | 0,17 s | 0,17 s |
| 1. snímek, pomalá síť + CPU ×4 | 1,27 s | 1,27 s |

## Odchylky

1. **float32 polohy:** `Vector2` z `vector_math` ukládá `Float32List`. Každý zápis polohy (`setValues`, `sub`) se v Dartu
   zaokrouhlí na float32, aritmetika mezi tím je double. TS to dělá stejně přes `Math.fround` (`rules/vec.ts`); bez toho
   se dráhy rozjely v 7. platné číslici. Našly to zlaté vektory.
2. **Pevný krok 1/120 s** místo Flame `dt` za snímek (strop 1/20 s zůstává). Výsledek kola tak nezávisí na FPS.
3. **Náhoda:** `dart:math` `Random` se nekopíruje. Dump má `LcgRandom implements math.Random` nad stejným LCG
   a `gameRandom(seed)` v TS dává tah po tahu stejné `nextInt`, `nextDouble` a `nextBool`. Díky tomu jdou přehrát
   pravidla, která berou `Random` (spawner, `FlightPath.random`), a `?seed=` dává opakovatelné kolo pro videa.
   Hra bez seedu bere `Math.random`.
4. **Paleta** se čte ze zdrojáku `palette.dart` (`dart:ui` v Dart VM nejde spustit), ne z dumpu. Hlídá ji `config-sync`.
5. **Kořen repa:** Flutter appka je v kořeni, ne v podsložce. Šablona s tím zatím nepočítá; cesty v `web.yml`
   a `copy-assets.ts` jsou upravené ručně.
6. **Kachna z okraje na FX canvasu:** Flame ji kreslí s `clipRect` na hrací plochu a s prioritou nad kachnami. Na webu
   jde na 2D canvas nad Babylonem (pod kroužky a body), kde je ořez zadarmo a hlava se překresluje každý snímek
   (mrkání, omámení). Pořadí tahů z `Random` je stejné, jen poloha podél okraje se táhne hned v konstruktoru,
   ne v `onLoad` o krok později; spawner (zlaté vektory) to neovlivní.
7. **Kosmetická náhoda** (mraky, peří, rákosí) bere `Math.random` nebo vlastní LCG, ne herní `Random` jako v appce. `?seed` tak
   opakuje kolo nezávisle na efektech; rákosí stojí jinde než v appce.

## Odkazy

`?debug` (FPS, hitboxy, výstřely s kompenzací zpoždění), `?seed=<n>` (opakovatelné kolo, přeskočí menu),
`?play` (rovnou do kola), `?skin=<id>` (skin zdarma bez uložení, pro videa).
