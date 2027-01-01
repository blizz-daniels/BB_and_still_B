# Kings of Kala • West Island daily life

## Install one patch

The work stays inside the development flags. Start with a separate save profile. Keep the existing private asset setup. The source package contains no private motion binaries.

- Use `West-Island-Daily-Life.patch` on the original main snapshot `65091db6654384448f8a3b92ea31739d3e364aa3`.
- Use `From-Movement.patch` on the movement checkpoint `f42d663`.
- The numbered files in the steps directory split the latter patch at checkpoint `913196d`. They apply in order. Use them only if you did not apply either combined patch.

Run `git apply --check PATCH` then `git apply PATCH` with one chosen path. On an unchanged tree, `git apply -R PATCH` rolls that patch back. Reverse the numbered steps in descending order. Run `npm ci` if dependencies need installation, then `npm run dev`. The base rig and private supplements retain their original checks.

## Play and inspect

Open `/?population=district&start=court&inspect=1#play` for a midday pickup game. Expand West Island on the left. Select Daniel Oke and advance five minutes. The inspector tracks who is present and the active pair. Choose Player camera to return to Charles. Select a worker to see the next scheduled commitment, work order, location, travel state and recent events. Time buttons advance everyone. They skip transient street hazards, so use them only between observations.

For a morning run use `/?population=district&inspect=1#play`. Add `&motor=physical` before the URL fragment for the experimental sedan handoff near Charles. Add `&lifts=off` from a fresh session to plan the stairs-only case. Follow mode does not relocate the player, request remote building interiors or simulate another camera's neighbourhood. A distant follow can run beyond the streamed environment. Emeka has a separate data channel. The route preview HTML offers all 24 identities including Emeka.

The canvas exposes JSON via `dataset.neighbourhood`, `dataset.trips`, `dataset.pilot` and, when the panel is enabled, `dataset.citizenMetrics`. The trip channel separates actual service calls from legacy through traffic. The metrics report frame intervals and population step cost for at most 240 render frames, plus the latest reported render call count. Rendering cost, street simulation and population simulation are different measurements.

## Systems and limits by phase

| Phases | New evidence and behaviour | Still open |
| --- | --- | --- |
| 01–02 | Recounted 690 venues plus Kalos Grand, 571 upper-floor buildings, 327 lifts, 2,560 units, 502 flats, 1,949 bays, 1,103 initially vacant bays, 19 half courts, 14 sports sites and 28 motor routes. | Geometric counts alone cannot prove accessibility. No baseball diamond identified in the public-space registry. |
| 03–04 | Census.csv records the pilot. The 23 added residents retain their previous addresses. Each save now records the sorted home, resource and vehicle assignment list. Old version 1 records get defaults. Incompatible assigned registries are rejected before applying the player save. | Changed assignments require a deliberate migration. Historic weather and autonomous household formation remain incomplete. |
| 05–06 | Assigned bed endpoints, five alternative routes through mapped lift shafts, stairs for the others and all 23 in the outage test. Streamed models carry task props. | Lift geometry is projected. Actual cabin calls, door contacts, lying down and uninterrupted physical accessibility still require verification. |
| 07–09 | Bay claims renew on approach and release when occupied, expired or parked. A blocked courier waits. The optional sedan controller uses the game's wheel physics, follows a lookahead point and delays arrival if behind or still moving. A limited Grand circuit batch uses the existing kerb braking, tracks booking IDs, cancels missed stops and changes bus driver records after a service cycle. | The hatchback and van remain projected. There is no general rerouting for permanent roadblocks, alternative bay search, visible taxi passenger transfer, persistent legacy fleet position or bus depot. Driver relief is a record change. Existing priorities and intersections remain in place. |
| 10–12 | Files move through review, missing evidence, correction and approval. One guest ID occupies the logical hotel room until checkout. Cooks hand over stock. The server collects payment, the shop debits the household, and the kitchen consumes groceries. The six gallery panels remain a decorative project with interrupted work and inspection. | No verified physical room delivery, structural construction, seated furniture alignment or complete office and bank ledger integration. |
| 13–15 | Uche and Chioma meet, wait according to trust, reschedule, share a job lead and record applications. A caregiver calls home. The active basketball pair rotates by fatigue and availability. Rain suspends play. Journal history is capped at three notes per ID. | The actors use existing animation takes with attached props. Ball flights are scripted. General relationships, witness reporting and unscripted hobbies need broader support. |
| 16–18 | A 30-day observed versus skipped comparison, repeated restores, a year soak, a two-minute traffic test, interactive replay, frame diagnostics and edited footage are included. | No full-district conversion, legacy civilian replacement, physical device certification, long uncut player follow or public deployment. |

## Reproduction notes

Run `npm run typecheck` and `npx vitest run --maxWorkers=2 --disableConsoleIntercept tests/unit/{island-life,island-community,island-motor,week,week-audit,neighbour,route-safety}.test.ts` in Bash. Set CENSUS, WEEK_AUDIT and SOCIAL to file paths for the optional diagnostic exports. The 20-request queue case is an isolated capacity test. It does not send 20 physical people through one doorway.

The seven-day simulation produced 14 file approvals, 20 paid meals, five grocery purchases, seven games, five hotel stays, seven kitchen handovers and 54 guard checks. The prototype uses a ₦6,000 daily allowance, ₦600 meals and ₦1,200 grocery purchases. The money is simulated separately from Charles's wallet. Uche recorded five applications. Court rotation produced 35 substitutions. The gallery reached inspection after six panels. File 0-2 goes back for correction before approval. A missing evidence file carries over until the next day.

Host measurements in the focused run were 0.012 / 0.029 / 0.078 ms at p50 / p95 / p99 for a five-minute advance and obstacle readout over 8,640 samples. Twenty independent seven-day cohorts took 334 ms together. Those runs model independent neighbourhoods and do not test 460 simultaneous interacting actors. A year skip after one week took 553 ms, with 6,191 characters of district JSON. Do not interpret those CPU tests as frame rates.

The 65.875-second silent edit uses the game’s street, parcels, interiors, models and saved-state logic in a dedicated software WebGL scene. The camera and rain are scripted. The first part advances at the game clock, followed by an accelerated 3.33× morning route. The two camera sections of Emeka's route use matching absolute simulation times. The stair camera briefly passes behind geometry. Traffic and player physics are omitted from the capture. The interactive HTML replays just the calendar, planned trips and services, including selectable disruptions.

## Test environments

Chromium ran in software WebGL with concurrent tests and rendering jobs. Both controls selected NPC-0241 and advanced one day. These are short development checks including shader compilation and the time jump, not phone or GPU benchmarks. The sample counts are too small for a performance sign-off.

| Layout | Samples | Frame p50/95/99 in ms | Population advance p50/95/99 in ms | Last render calls |
| --- | ---: | --- | --- | ---: |
| 820 × 410 touch, Balanced | 22 | 316.60 / 9883.00 / 17849.30 | 2.20 / 7.50 / 10.10 | 397 |
| 1024 × 576 desktop, High | 33 | 216.70 / 14132.70 / 23832.40 | 2.20 / 20.30 / 85.50 | 525 |

Room 405 is a logical Grand booking based on the fourth-floor front suite. Charles’s 601 is excluded. The opt-in roster is unchanged at 24. The three actors in the immediate court scene were streamed from that cohort. No sustained PC or Android frame-rate result is claimed. The larger regression run recorded 528 passes, 18 skips and seven failures across charles-motion, west-fight and west-gear. The same seven failures were previously reproduced on the clean baseline. The final full run includes the original traffic checks alongside the new community and vehicle tests. The focused run passed 74 checks, and a separate run passed all 11 checks across the two life test files. Current focused results are in Verification.txt. The private Mixamo supplement is unavailable for a release build.

## How to use the separate review files

Open West-Island-Seven-Days.html locally. Choose Delay Chioma on Monday, scrub to 13:20 Monday, then try lunch on Tuesday. Compare trust and applications. Select Midday rain and choose Court to see play suspended. For the car disruption, inspect Emeka before and after 15:00 Monday. The household balances, file stages and last three memories update with the simulation. Each scenario starts from the same seed.

West-Island-Daily-Life.mp4 shows a pickup game, a rain interruption, Uche at the cafe, Dayo returning from the market and Emeka leaving his flat for work. No filmed interaction demonstrates a successful full physics commute through traffic. The obsolete movement and population instructions inside older checkpoint notes apply only to those earlier packages.

## Vehicle results

The full-size sedan used the Market Street Sedan physics profile on a flat Rapier surface using the actual home and office route coordinates. The first trial oscillated near a tight corner. Allowing the route clock to advance when its four-metre lookahead point comes within three metres solved the stall. The same chassis finished the outbound leg in 5,181 physics steps and the return in 5,567 at 60 Hz. Its centre stopped 0.55 m from the office bay target and 0.54 m from the home target. Both legs met the speed threshold. The test excludes physical buildings, grades, gates, other traffic and full bay alignment.

A 120-second Grand circuit test ran actual traffic updates with three requests, two completed fares, one still open, no cancellations and no completed service delivery. A separate controlled state test completed pickup, drop-off and unloading, cancelled a missed call and rotated a bus driver after eight stops. That controlled check does not establish end-to-end passenger transport.

## West Island social clearance • 1 January 2027

The street controller checks short bypasses with a swept pedestrian capsule and preserves the original destination. It looks ahead for stationary groups, changes sides when blocked, and waits or turns back when it cannot find an opening. Existing crosswalk and emergency movement retain priority. Bus passengers can recover their queue position if it is free.

Conversation checks use physics in the loaded neighbourhood. Street actors select a visible speaker and turn toward the live position. The current speaker turns toward a listener. An absent or obstructed partner ends the greeting. Neighbour, workplace, shore, household and venue actors use the same world-space visibility checks. The seated animation keeps its original seat anchor.

For regression checks run tests/unit/west-social-space.test.ts with Vitest. Review the Beach Hotel parcel WI-975-4172 with a walker on each side of the front fence. They should pass the rail without greeting, then face each other at the opening. Send a walker through a blocked forecourt and verify they pass the obstacle without losing their original destination. Repeat with a stationary three-person group.

The review film uses controlled starts, a temporary solid planter and the production street update and drawing code in an isolated scene. Traffic and the player are absent. The review fixture adds no permanent obstacle or scripted encounter to the district.
