# MVP roadmap

What is left before the MVP described in [PRD.md](PRD.md) is done, as a checklist. Progress is ticked in issue [#84](https://github.com/dejvicek/tourneyhub/issues/84); this file follows it. Work after the MVP is in [ROADMAP.md](ROADMAP.md).

The MVP is split into 16 packages, P1 to P16. The critical path is P1 → P5 → P7 → P8 → P9 → P10 → P11 → P12 → P13 → P14 → P16; P15 can run alongside.

## 1. Done

- [x] P1 Schema decisions: fields, hand placements and game scores.
- [x] P2 and P3 Accounts and sign-in (JWT with a refresh token, ADR-006).
- [x] P4 Instance admin: sign-up code, organizer list, password reset, CLI ([#40](https://github.com/dejvicek/tourneyhub/pull/40)).
- [x] P5 Leagues, players and seasons.
- [x] P6 Engine core: lots, league ranking, seeding, DYP draws, places, season points ([#36](https://github.com/dejvicek/tourneyhub/pull/36)).
- [x] P7 Tournament setup: format, players, pairs, DYP halves, draws and seeds ([#37](https://github.com/dejvicek/tourneyhub/pull/37)).
- [x] P8 Round robin, results and match formats ([#39](https://github.com/dejvicek/tourneyhub/pull/39), [#45](https://github.com/dejvicek/tourneyhub/pull/45)).
- [x] P9 Fields ([#50](https://github.com/dejvicek/tourneyhub/pull/50)).
- [x] P10 Knockout, finishing and season standings ([#57](https://github.com/dejvicek/tourneyhub/pull/57), [#58](https://github.com/dejvicek/tourneyhub/pull/58), [#66](https://github.com/dejvicek/tourneyhub/pull/66)).
- [x] P11 Share link ([#44](https://github.com/dejvicek/tourneyhub/pull/44)) and milestone M1, the DYP evening end to end in e2e ([#47](https://github.com/dejvicek/tourneyhub/pull/47)).
- [x] P12 Swiss: pairing, standings with BH1 and BH2, rounds, tie-breakers locked once the knockout is drawn ([#38](https://github.com/dejvicek/tourneyhub/pull/38), [#43](https://github.com/dejvicek/tourneyhub/pull/43), [#90](https://github.com/dejvicek/tourneyhub/pull/90), [#95](https://github.com/dejvicek/tourneyhub/pull/95), [#97](https://github.com/dejvicek/tourneyhub/pull/97), [#136](https://github.com/dejvicek/tourneyhub/pull/136)).
- [x] Remove the demo mode, D1 to D5 ([#91](https://github.com/dejvicek/tourneyhub/pull/91), [#97](https://github.com/dejvicek/tourneyhub/pull/97), [#101](https://github.com/dejvicek/tourneyhub/pull/101), [#103](https://github.com/dejvicek/tourneyhub/pull/103), [#104](https://github.com/dejvicek/tourneyhub/pull/104), [#111](https://github.com/dejvicek/tourneyhub/pull/111), [#113](https://github.com/dejvicek/tourneyhub/pull/113), [#115](https://github.com/dejvicek/tourneyhub/pull/115), [#121](https://github.com/dejvicek/tourneyhub/pull/121)). The fake API of the frontend tests stays; [#120](https://github.com/dejvicek/tourneyhub/issues/120) tracks replacing its engines with fixtures.

## 2. Small follow-ups

- [x] Sit-out order: not the round before, then fewest sit-outs (BR-058, BR-063) ([#60](https://github.com/dejvicek/tourneyhub/issues/60), [#87](https://github.com/dejvicek/tourneyhub/pull/87)).
- [x] Game difference in round-robin standings, column only in best of 3 and best of 5 (BR-101) ([#61](https://github.com/dejvicek/tourneyhub/issues/61), [#85](https://github.com/dejvicek/tourneyhub/pull/85)).
- [ ] Code for the answers from issue #48 ([#75](https://github.com/dejvicek/tourneyhub/issues/75)); its 19 items Q1–Q46 are ticked there. Q2 is done: a round robin takes at most 16 entries and no late entries ([#131](https://github.com/dejvicek/tourneyhub/pull/131)).
- [x] [#106](https://github.com/dejvicek/tourneyhub/issues/106) (sit-out column in the standings, FR-060) ([#148](https://github.com/dejvicek/tourneyhub/pull/148))
- [x] [#109](https://github.com/dejvicek/tourneyhub/issues/109) (flaky fake test: Monster DYP round-2 top player by league ranking) ([#110](https://github.com/dejvicek/tourneyhub/pull/110))
- [x] [#128](https://github.com/dejvicek/tourneyhub/issues/128) (a shared 5th place earns 1 point with the default table, BR-111): the rule ([#130](https://github.com/dejvicek/tourneyhub/pull/130)) and the engine's points ([#132](https://github.com/dejvicek/tourneyhub/pull/132)).
- [ ] Non-qualifiers earn no placement points when a knockout follows the group phase (BR-110, [#129](https://github.com/dejvicek/tourneyhub/issues/129)): the PRD sentence, the engine's points for every format with a knockout, tests; the help line of FR-049 says "and is replaced".

## 3. Rest of the MVP

- [ ] **P13 Monster DYP** (FR-041, FR-045; BR-060 – BR-063, BR-081 – BR-084; ADR-010, ADR-011)
  - [x] Engine: round draws, standings, knockout entries ([#41](https://github.com/dejvicek/tourneyhub/pull/41)).
  - [x] Services and API: start, rounds, top players (`entries.is_top_player`) ([#103](https://github.com/dejvicek/tourneyhub/pull/103)).
  - [x] Knockout modes: seeded pairs, singles, A little mercy, Lord have mercy ([#105](https://github.com/dejvicek/tourneyhub/pull/105), [#108](https://github.com/dejvicek/tourneyhub/pull/108)).
  - [ ] Lord have mercy re-mix ([#63](https://github.com/dejvicek/tourneyhub/issues/63)):
    - [x] Step 1, data model and engine: a stored draw per knockout round (DATA-MODEL D4 and D5, ADR-009, ADR-010); the draw of later rounds, the result lock and places per player in the engine ([#93](https://github.com/dejvicek/tourneyhub/pull/93)).
    - [x] Step 1, services, API and screens: drawing and deleting a knockout round, finishing, the round-by-round view on the organizer's screen and on the share link, and the option on the start-knockout screen ([#107](https://github.com/dejvicek/tourneyhub/pull/107), [#108](https://github.com/dejvicek/tourneyhub/pull/108)).
    - [x] Step 1, disabling a player in the knockout: the control on the knockout screen, through P14's disable route (decision A; FR-044, BR-147) ([#118](https://github.com/dejvicek/tourneyhub/pull/118)).
    - [x] Step 2: replacements ([#118](https://github.com/dejvicek/tourneyhub/pull/118)).
    - [x] Order of re-mixed pairs sharing a place ([#94](https://github.com/dejvicek/tourneyhub/issues/94)): answered, by the better group-phase place of their players (BR-145) ([#130](https://github.com/dejvicek/tourneyhub/pull/130)); the order in `engine/remix.py` is done ([#141](https://github.com/dejvicek/tourneyhub/pull/141)).
    - [x] Decisions of the replacements PR ([#119](https://github.com/dejvicek/tourneyhub/issues/119)): answered, the organizer picks each replacement and a spot's points are split (BR-148, BR-151) ([#130](https://github.com/dejvicek/tourneyhub/pull/130)). Done: the organizer's pick on the draw's preview, the BR-151 split and the help line on the knockout screen (FR-049) ([#141](https://github.com/dejvicek/tourneyhub/pull/141)). The Czech labels "Vypnout" / "Zapnout" / "Mimo hru" are done ([#137](https://github.com/dejvicek/tourneyhub/pull/137)). The e2e spec is part of P16's Monster DYP evening.
    - [ ] A non-qualifier who comes in, and a leaver without a replacement ([#129](https://github.com/dejvicek/tourneyhub/issues/129)): answered, a non-qualifier brings 0 points of their own (BR-110, see section 2) and nobody moves up; a leaver without a replacement is placed with their pair, as the replacements PR builds it; the 0 points follow with the BR-110 item in section 2.
    - [x] Check the bracket size of round 1 in `remix_state` ([#96](https://github.com/dejvicek/tourneyhub/issues/96)) ([#107](https://github.com/dejvicek/tourneyhub/pull/107)).
  - [x] Screen 13 and marking top players on the real API ([#104](https://github.com/dejvicek/tourneyhub/pull/104), [#105](https://github.com/dejvicek/tourneyhub/pull/105)).
  - [x] Which draw to use when every grouping repeats a partner ([#79](https://github.com/dejvicek/tourneyhub/issues/79), [#83](https://github.com/dejvicek/tourneyhub/pull/83)).
- [ ] **P14 Late players and disabling** (FR-044, FR-047, FR-048; BR-045, BR-054, BR-064, BR-067)
  - [x] Disable and enable a participant (written as a target state, ADR-008). ([#113](https://github.com/dejvicek/tourneyhub/pull/113))
  - [x] Late entries in Swiss and Monster DYP. ([#115](https://github.com/dejvicek/tourneyhub/pull/115))
  - [x] A late pair in Doubles (FR-047). ([#147](https://github.com/dejvicek/tourneyhub/pull/147))
  - [ ] Several late entries in one step (FR-047) ([#142](https://github.com/dejvicek/tourneyhub/issues/142)).
  - [x] Round robin with late entries: decided, none in the MVP (FR-047); BR-054 moves to the roadmap (RM-35), since an exact search of it is too slow for 16 entries ([#62](https://github.com/dejvicek/tourneyhub/issues/62)) ([#130](https://github.com/dejvicek/tourneyhub/pull/130)).
  - [x] Round robin: seeds 1 and 2 as the last match of the last round (BR-051) ([#116](https://github.com/dejvicek/tourneyhub/issues/116)) ([#143](https://github.com/dejvicek/tourneyhub/pull/143)). Whether the fields hold that match back: [#144](https://github.com/dejvicek/tourneyhub/issues/144).
  - [x] A late entry takes a bye; warning about the Buchholz tie-breakers. ([#152](https://github.com/dejvicek/tourneyhub/pull/152))
  - [x] Screen 12 on the real API. ([#115](https://github.com/dejvicek/tourneyhub/pull/115))
- [ ] **P15 Deployment** (ADR-005, ADR-014)
  - [ ] CI pushes the images to GHCR after e2e on `main`.
  - [ ] VPS, domain, Let's Encrypt, HSTS rolled out in stages.
  - [ ] The api uses its own database role, not the superuser.
  - [ ] Backups with `pg_dump` off the VPS, with a tested restore.
  - [ ] Monitoring that alerts a person; log retention; secrets.
  - [ ] Open: who gets the alerts; EU hosting and the privacy note. Answered in #84: the alerts go to dejvicek by email, dejvicek is the data controller (FR-101), any EU host for the instance and its backups (FR-100); the PRD takes it with the P15 docs change.
  - [ ] Schedule `tourneyhub cleanup` (login and sign-up attempts) on the server.
  - [ ] Set `VITE_PRIVACY_CONTROLLER` and `VITE_PRIVACY_CONTACT` where CI builds the production image (FR-101).
- [ ] **P16 Pilot readiness** (FR-082; ADR-012, ADR-013)
  - [ ] e2e of a Monster DYP evening, with a Lord have mercy knockout in which one player leaves, the organizer picks a replacement and the tournament finishes ([#119](https://github.com/dejvicek/tourneyhub/issues/119)).
  - [x] e2e on Android Chromium and WebKit ([#158](https://github.com/dejvicek/tourneyhub/pull/158)).
  - [x] Accessibility report (axe) in both themes ([#158](https://github.com/dejvicek/tourneyhub/pull/158)).
  - [x] Test that entering a result takes 3 taps ([#158](https://github.com/dejvicek/tourneyhub/pull/158)).

