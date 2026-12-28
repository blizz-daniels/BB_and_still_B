# Kings of Kala · Enjoyment Don Finish

## Isometric routes and shoe contacts · 22 December 2026

Press **M** or click the minimap. Search the directory, tap a labelled place or select open ground. Each stop has a number. Tap its name to centre and zoom, or use × to remove it. Use **Follow route** to return to play. **Back** or **Esc** discards pending changes. Clear the list and select **Track current errand** to resume the story directions. Reaching the last pin also resumes the task.

**Q** keeps the two friends' routes separate while the game is open. The route line connects points directly. Find a safe way around walls and across the road.

**Play Chapter One in New Haven.** With Node 24, run `npm ci` and `npm run dev`. Open [the menu](http://127.0.0.1:5173/) and choose **New Game → Start the day**. The extracted player has its own local launcher. Run `node play.mjs` and use [the player menu](http://127.0.0.1:4174/). Use the same address and browser profile every time.

![Start of the day](evidence/day-one/recap.jpg)

Click the scene. **WASD** moves, hold **Shift** for a jog indoors or a sprint outdoors, **Space** jumps outdoors and mouse drag turns the camera. **N** faces north. Use **Q** to switch, **E** for fixtures, approach doors and gates to swing them open, **T** to talk, **F** to board, request a stop or get off. In the compact, steer with **A/D**, accelerate or reverse with **W/S** and brake with **Space** and sound the horn with **H**. Use **M** for the map, **J** for the journal, **P** to save and **Esc** to back out or pause.

Take Charles southwest to Mommy Twins. Buy the smaller basket or earn enough for the larger one. Accept the lunch job and collect the sealed order. Follow Road 8 on foot or take the shuttle to Bisi at dispatch. Bring Reggie to Sodiq southeast of the flat. Pay or arrange credit, buy petrol if desired and roll K17 back through the compound gate. Connect it at the outdoor pad. Fill it and start it to power the flat when the grid is off. Get both friends downstairs, compare notes and continue exploring. The errands can be reversed.

## Scope and acceptance

| Step | Browser result | What the evidence establishes |
| --- | --- | --- |
| A · Reproduction | Passed with existing failures recorded | [Both baselines and source decisions](TYRON_INTEGRATION.md). Clean installs, builds, captures, original save and movement checks. The donor still has five failing tests. Some donor interactions were checked through its scene tests. |
| B · Foundation | Passed for the selected transfers | Actual donor chunk lifetime, daylight, resident sweep, footfall phase and six local WAVs run in the shared KoK player. [Modules](../src/engine/tyron/) and [tests](../tests/unit/kalagun.test.ts). No donor or editor server needed. |
| C · Neighbourhood | Passed for the opening block | Four connected places, physical gate and doors, occupied flat, open construction, stair climb and descent, walk in both directions, ride and alight, switch to the friend left behind. The compact can be driven and parked. |
| D · First day | Passed | Charles-first, Reggie-first and walking recovery reached free roam. One courier, one payout and different money, inventory, knowledge and supper states. |
| E · Continuity | Passed | Closed the game tab during a paid journey and before and after supper. Continued from the normal menu. Repeated handoff and scene checks, storage refusal, stale writes and recovery covered. |
| F · Review | Passed for browser review | Repeated journeys, video frames, recorded audio, fixes, regressions, launcher and local evidence. The Windows performance target remains open. |

## What changed

The writable game is `blizz-daniels/BB_and_still_B`. The original history and master are available at `478544b23ae64951838037c23f41dc15fe9eec34`. The local branch is `kala/kalagun-day-one`. Source adoption and imports are in `2ce031a`, the connected day in `3c4558a`, and player packaging, replay and exit work in `0b7b7ce`. Use `git diff --name-status 478544b HEAD` for the exact change list. There is no push or deployment.

- [The source ledger](kalagun-pack.json) records full references, stable asset IDs, dimensions, material and node counts and GLB hashes. [Tyron integration](TYRON_INTEGRATION.md) maps decisions, licence dependencies and evidence. The only donor media transferred are six original synthesised WAVs. KoK keeps its character identity, clothing, movement, vehicle condition, physics, settings and studio.
- [The importer](../scripts/import-kalagun.mjs) reads the demo or an optional fifth argument containing a World Builder export. It validates the export against the source schema and checks graph references, pairs, units, root and required nodes, duplicate IDs, dimensions, external dependencies and collision presence before emitting the selected files. Nonmatching version, hinge and vehicle sidecars have negative tests. The complete [source export](kalagun.blueprint.json.gz) retains the original layers and network. The editable building projects stay in the source repository.
- [World coordinates](../src/world/kalagun.ts) preserve metres, +X east, +Z south and the original origin. Plots 0029, 0030 and 0031 sit at (242,370), (225,414) and (258,437). Road 0039 supplies the park anchor at (318,356). Convert clockwise rotation once. The compound turns 8 degrees. The shop entrance faces the road. The compact manifest carries the polylines and plot transforms. Source graph validation covered 83 edges.
- [Chapter code](../src/gameplay/kalagun/) owns the half-built home variant, shop dressing, dedicated garage and park, character routes, interaction selectors, street, shuttle and compact. Buildings use the two source GLBs with dedicated collision and interaction geometry. The two vehicles use +Z creator rigs with one basis rotation, separate steering and spin, a hinged front door or sliding passenger door and seat markers. The creator originals are intact.
- [Day transactions](../src/simulation/day.ts), [supper](../src/simulation/supper.ts) and [checkpoint validation](../src/simulation/checkpoints.ts) own the playable state. The React menu loads the wardrobe schema separately so it can validate Continue without requesting the studio or character renderer.
- The original **Explore Kalagos** route and its existing documents stay independent. The development build retains `#characters`, `#assets`, `#world` and `#sandbox`. The chapter uses `#new`, then `#day/<slot>`. The browser database remains `bb-and-still-b`. The new document is `kalagun-chapter-one-v1`. A slot keeps its current and previous valid revision in one IndexedDB edit. A second writer fails visibly. Browser profile, host and port define a save location. The pause menu lists other slots. A refused write is reported. Use **Save & exit** to commit before closing.

## Journey evidence

All screenshots, recordings and journal samples below came from the game. The [replay driver](../scripts/play-day.mjs) uses keyboard, mouse and visible controls. It reads pose and render counters to time movement and checks the saved copy against each ledger. It never places a character or writes a fixture into the campaign. Each journey begins in an empty Playwright context.

| Route | Charles | Reggie | Result |
| --- | --- | --- | --- |
| [Charles first](evidence/day-one/route.json) | ₦800 − ₦650 for rice and beans − ₦100 fare + ₦1,200 = **₦1,250** | ₦700 − ₦500 bill − ₦200 petrol = **₦0** | [K17 powering the flat](evidence/day-one/generator.jpg), grid off, debt zero. The post-supper checkpoint shows 35.52 game minutes of fuel. |
| [Reggie first](evidence/day-one/reverse.json) | Same purchase, fare and payment, **₦1,250** | **₦700** cash, **₦500** owed | [Empty tank](evidence/day-one/empty.jpg) gives directions back to Sodiq. Grid on. [Saved after skipping](evidence/day-one/on-credit.json). |
| [On foot](evidence/day-one/on-foot.json) | ₦800 + ₦1,200 − ₦950 = **₦1,050** | Paid bill and bought petrol, **₦0** | Declined, returned, picked up, walked to dispatch, walked back and bought the previously [unaffordable basket](evidence/day-one/short.jpg). [Second purchase](evidence/day-one/recovered.jpg) and [final save](evidence/day-one/walking-save.json). |

In the Charles-first run, the [moving shuttle save](evidence/day-one/in-transit.json) has Charles, the sealed order, the stop request, 36.375 m of route travel and one fare. [Switch away](evidence/day-one/distant.jpg) and [resume travel](evidence/day-one/restored.jpg). A second attempt at the counter reports [already signed](evidence/day-one/duplicate.jpg). Compare [before supper](evidence/day-one/before-supper.json) with [after supper](evidence/day-one/after-supper.json). The completion fact is recorded once. [The journal](evidence/day-one/ledger.jpg) remains available in [free roam](evidence/day-one/continued.jpg).

Tests also exercise a penniless buyer, Reggie as courier, a shared purchase, a rejected handoff, closed counters, the return of a missed shuttle, a blocked pedestrian route, insufficient fuel, corrupt latest data, interrupted writes and separate slots. These checks supplement the three played paths. The HUD values for relationship, wealth and reputation are provisional calculations.

## Visual review and corrections

| Finding | Change and repeat observation |
| --- | --- |
| [Empty shop and open sky](evidence/day-one/counter-before.jpg) | Added a ceiling, stock, signs, counter and local warm light. [Same approach to Mommy Twins](evidence/day-one/counter.jpg). |
| [Shuttle roof hid the recipient](evidence/day-one/park-before.jpg). [The first camera change still clipped the cabin](evidence/day-one/park-intermediate.jpg). | Extended camera obstruction to cabin height and raised the riding follow position. [Charles and Bisi are both visible](evidence/day-one/paid.jpg). [Boarding view](evidence/day-one/board.jpg). |
| [Bus waited while Charles stood in its lane](evidence/day-one/yield.jpg) | Kept pedestrian yielding, retraced the route along the shoulder and crossed away from the stopped bus. [Successful return crossing](evidence/day-one/crossing.jpg). No test teleport or collision bypass. |
| Stair and outdoor placement clearance | [Ground floor](evidence/day-one/flat.jpg), [ascent](evidence/day-one/stairs.jpg), [unfinished landing](evidence/day-one/landing.jpg), [descent](evidence/day-one/down.jpg). The capsule centre rose from 0.85 m to 3.98 m and returned. [K17 on trolley](evidence/day-one/trolley.jpg). Refresh props after panel actions and show a running indicator. |
| Time and power | [11:59 near midday](evidence/day-one/day.jpg), [18:59 dusk](evidence/day-one/dusk.jpg), [19:00 outage](evidence/day-one/outage.jpg). Same entrance and seed, small pedestrian displacement. Light inside the door drops out. Darkness remains after reopening. Night faces are dim. |
| Driving, parking and restart | [Beside the compact](evidence/day-one/gate-car.jpg), [driving](evidence/day-one/drive.jpg), [reloaded parking position](evidence/day-one/park-reload.jpg). The compact has a distinct saved pose and condition. Reset seated limbs when leaving a vehicle. |

The separate **Kings-of-Kala-Reggie-first.webm** is an 800 × 450 VP8 and Opus gameplay capture of the credit route. The four tabs were joined with estimated audio offsets. Watch 00:18–00:34 for stair clearance, 01:20 for the trolley, 01:46 for the gate, 02:41–02:54 for boarding and the moving shuttle, 03:13–03:19 for dispatch and about 04:13 for the return. The skip branch is intentional. This capture predates the last indicator and exit polish. Inspect [the full conversation opening](evidence/day-one/supper.jpg) and [final response](evidence/day-one/answer.jpg) alongside the separate Charles-first audio.

## Audio

The driver taps the game master into MediaRecorder. The Charles-first supper recording **Kings-of-Kala-Supper.ogg** contains 55.75 seconds of the actual mix. Correlation against decoded 8 kHz mono references located rice at 5.00 s, Charles at 12.28 s, ride at 21.34 s, repair paid at 30.05 s and running at 38.79 s. Correlations were 0.88–0.94. The generator sits near 73 Hz under speech. The earlier scripted advance sometimes interrupted 4.27 s phrases. The replay now waits at least 4.85 s before advancing, and the five recorded cues have space to finish. Players control the pace.

The pre-ride audio contains grass around 22.87 s, stone around 25.89 s and the stationary shuttle near 49 Hz at 68–78 s. Pitch variation reduces exact waveform matches. The contact counter grew from 0 to 43 before boarding and stayed at 43 during the ride. These are signal and event checks. Exact video alignment, accent quality and final voice performance need human review. The voices are temporary Flite guides and the motors are synthesised.

## Verification and performance

Node 24.22.3 and npm 11.19.1 on Debian 13, x64 AMD EPYC 9V45 host, four CPUs by quota and a 16 GiB cgroup. Bundled Chromium 148.0.7778.96 with SwiftShader WebGL 2. Low preset, internal scale 0.85, no shadow map. Seed 1073. All measured routes used the Vite player build through loopback. Only the source builds need an npm installation.

| Check | Result |
| --- | --- |
| `npm ci`, `npm run check` | Lockfile installed. TypeScript and **63/63 tests in 14 files** passed, up from 46 baseline tests. |
| `npm run test:e2e` | Builds the development and player editions and runs Playwright. **31/31 passed** after the final runtime change. Vite still flags the large lazy physics and rendering payload. |
| `npx playwright test tests/browser/kalagun.spec.ts --grep 'on 4174' --repeat-each=5 --workers=1` | **5/5** independent grid, save, close and reopen checks passed after fixing exit. No timeout increase. |
| Import contract | A second conversion with the four source revisions produced the same pack. All six WAVs match the donor byte for byte. Both real buildings and both vehicles load locally. Missing metadata gives a retry screen. |
| Player distribution | The chapter runs from the bundled Node loopback host, with no studio destinations, third-party requests, sibling repositories or editor servers. The player ZIP passed its integrity test. |

Initial regressions were retained for diagnosis. A timed walk to Clockmaker Court on the original branch missed the stop. The compact could also overshoot the narrow parking window. Polling the map at 40 ms intervals keeps the stopping constraints and reload assertions intact. A title-screen test caught the early download of character definitions. The shared save schema is now separate. A quick exit occasionally failed the five-second Continue assertion. A diagnostic trace had the write committed at 3,112 ms, route change at 3,114 ms and a synchronous graphics context loss call from 3,144.5 to 8,481 ms. Preloading the extension did not remove the stall. We still dispose of GPU resources, world, input, audio, scene and renderer, shrink the detached buffer and leave final context reclamation to the browser.

[Ten 1440 × 900 visits](evidence/day-one/revisits.json) with a switch, save and return in one tab showed 1,031–1,960 ms from exit to Continue, 1,780–2,640 ms for loading into play and no accumulating canvases or context warnings. JS heap varied from 31.20 to 73.51 MiB and ended at 48.23 MiB. [Desktop capture during the camera blend](evidence/day-one/desktop.jpg). Separately, the [ten repeated flat entry and exit cycles](evidence/day-one/switches.json) at 960 × 540 held seven reported actors, 91–94 geometries and 41–42 textures. Bodies rose from 165 to 171 then fell to 168 as the bus left and returned. Tiles changed from 25 to 31 to 28. Heap at those checkpoints peaked at 49.6 MiB and ended at 26.9 MiB. No monotonic resource growth was observed over that window. Longer endurance testing remains open.

### Journey measurements

The [measurement script](../scripts/measure-day.mjs) counts active browser animation-frame intervals while no dialogue or menu is open. Wall duration includes pauses, screenshots, load and close time. Instrumentation and software rendering contribute to stalls. Runs 1 and 2 preceded the final exit change. The first overlapped a second recording. These are field measurements with different system loads, so they cannot isolate a code speedup.

| Charles-first, 1280 × 720 | Wall s | FPS | Median / p95 ms | Worst ms and location | Peak / end JS MiB | Nonzero save ms |
| --- | ---: | ---: | --- | --- | --- | --- |
| 1 · concurrent capture | 365.08 | 8.42 | 100 / 300 | 2,583.2 at reunion | 57.96 / 41.48 | 2.9–268.7 |
| 2 · packaged run | 332.99 | 10.47 | 83.3 / 233.3 | 516.7 at home, Charles (242.15, 369.68) | 66.24 / 41.20 | 1.6–385.7 |
| 3 · final launcher | 327.53 | 10.69 | 83.3 / 216.7 | 516.7 switching from the moving shuttle to Reggie at home (240.01, 371.22) | 56.44 / 34.02 | 1.2–352.4 |

[Full results](evidence/day-one/measurements.json) include the three 720p routes (route4, route6, route9), video route (route5), walking recovery and repeated entrance check. In the [final run](evidence/day-one/final-route.json), 2,675 active intervals covered 23–119 draw calls per frame, 10,774–130,948 triangles, 163–180 physics bodies, 5–10 reported actors plus driver, 25–37 tiles, 18–58 textures and 38–130 geometries. Preserve the observed 517 ms hitch as a performance issue to profile at the switch, including screenshot overhead.

The [first cold navigation](evidence/day-one/startup-0.json) reached the first pose sample in 1,385 ms including menu interaction. Local transfer times were 9.6 ms for the property, 3.0 ms for the shop, 13.8 ms for the bus, 13.1 ms for the compact and 16.7 ms for the lazy physics bundle. These are resource timings, excluding model decoding and GPU upload. The three following tab visits reached the pose sample in [1,015](evidence/day-one/startup-11.json), [1,014](evidence/day-one/startup-27.json) and [1,138 ms](evidence/day-one/startup-35.json). The launcher revalidates assets. The three exits took 864, 691 and 633 ms. The [final journal snapshot](evidence/day-one/final-save.json) shows one payment, no debt, grid off, 35.36 minutes remaining and supper complete. The last action verified through normal controls was opening the journal after continuing into free roam.

The other recorded run, Reggie-first at 800 × 450, took 262.18 s and averaged 11.71 FPS, with median 66.6 ms and p95 233.4 ms. The walking recovery took 274.96 s at 16.50 FPS with median 50 ms and p95 150 ms. Both overlapped other work. Do not read the different viewports as a controlled graphics comparison.

### Reproduce

From the source root, install Node dependencies and Chromium, run the tests, then keep the player preview running during the standalone journeys. Set `WIDTH=1280` in the shell for the measured route. Set `VIDEO=1` for clips per tab. The default viewport is 800 × 450. Each output directory receives local test captures, including read-only snapshots. The host in the player bundle can replace Vite preview for these journeys.

```sh
npm ci
npm exec -- playwright install chromium
npm run check
npm run test:e2e
npm run preview -- --mode player --port 4174
```

Run the following from another terminal.

```sh
WIDTH=1280 node scripts/play-day.mjs test-results/primary
VIDEO=1 node scripts/play-day.mjs test-results/reverse --reverse
node scripts/play-day.mjs test-results/walk --on-foot
WIDTH=960 node scripts/play-day.mjs test-results/inspection --inspect
node scripts/revisit-day.mjs test-results/revisit
node scripts/measure-day.mjs test-results/primary test-results/reverse test-results/walk test-results/inspection
```

To refresh content only, use Node 24 and the four local source checkouts.

```sh
npm run import:kalagun -- ../kok_world_builder ../kok-building-creator ../Kok-Vehicle-Creator ../tyron_myths_and_mythologies
```

### Limits and resume point

This browser chapter begins after the prologue. The opening block covers 122 × 104 metres. Twenty-four-metre terrain tiles share owners across both friends and vehicles. Buildings have bounded persistent collision. Visibility culling, batches of static 28 m street sections and resident promotion at 40 m with retirement past 52 m limit the active load. Navigation uses staged entrances within this block. The whole-city editor, arbitrary asset revision migration, full citizen lives, a general dispatch economy, structural vehicle deformation and complete Phase 10 are outside this checkpoint. Imported seat poses, hands, stride contact, trolley clearance and the lamp budget still need art review. The trolley follows Reggie with limited speed and no jumping. It lacks a separate articulated physics hitch.

This run cannot certify the §72 goal of 1280 × 720 at roughly 30 FPS on a 4 GB Windows system. The observed software-renderer times exceed 33.3 ms. GPU residency and whole browser or game-process memory, including the 1–1.5 GB planning budget, are unmeasured. A physical Windows machine with a compatible GPU is needed for that test. Profile the gate, Road 8 crossing and first cabin draw, then repeat the trip and ten entries with process and graphics memory counters. The owners’ source repositories remain unchanged. No owner decision blocks continued local work.

**Smallest next playable improvement.** Offer one additional optional on-foot delivery after supper. Let either friend take it, close the tab with the parcel, return to the same courier and verify one new receipt without changing the first delivery or replaying supper.

## Optional second order after supper

Finish supper with both friends. During trading hours (07:00 to 20:00), walk into Mommy Twins with either friend, press T, choose Second delivery and pick up the parcel. The gold route leads the named courier to dispatch. Save and exit, choose Continue Game, then hand it to Bisi with T. Check the journal for one additional ₦1,200 payment. The first order and supper remain complete.
