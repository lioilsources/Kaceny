# ROADMAP — Kaceny

Portrétní arkádová střílečka (Flutter + Flame, 90 s kola) s balíčky skinů, plus webový port v Babylon.js.

Rozdíl mezi plánem a skutečným stavem k **31. 12. 2026**, ověřeno proti hlavní větvi repa. Co z repa ověřit nejde, je označené „neověřeno“.

## Stav

- Stav: udržované
- Poslední commit 2026-12-23
- Sdílené balíčky: Ol1n Pass, telemetrie, žádost o hodnocení

## Zbývá

- [ ] Online žebříček: `androidLeaderboardId` je prázdné, `games-ids.xml` a iOS ID `kaceny.alltime` jsou placeholdery k nahrazení z ASC/Play Console (`README.md` „Still open“, `lib/services/leaderboard/games_services_leaderboard.dart`; neověřeno, zda je iOS ID skutečné).
- [ ] Skutečná grafika a SFX místo placeholderů (`assets/SPRITES.md`, `README.md`; zřejmě částečně vyřešeno generovanými skiny, neověřeno).
- [ ] Ověření animací 100 dříve statických skinů uživatelem (`Prompts/02-ANIMATE_ALL_SKINS.md`; neověřeno, zda schváleno).
- [ ] Webový port: měření výkonu na telefonu zbývá (`babylon/PORT.md`).
- [ ] Otevřené body z `Prompts/00-KACENY_PLAN.md` §10 (název hry, délka kola 90 s po hraní, combo ve v1) — nejspíš dávno rozhodnuto (neověřeno).

## Poznámky

- Žádný aktivní plán; v1.1.0 (Ol1n Pass) vydáno, animace všech skinů zmergovaná (#13).

## Údržba

Po milníku odškrtni hotové, doplň nové a oprav datum. Podrobnosti patří do plánů, tady je jen výtah.
